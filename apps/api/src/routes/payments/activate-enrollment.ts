import type { Prisma } from "../../generated/prisma/client";
import type { DbClient } from "../../db/prisma";

type PaymentMetadata = Record<string, unknown> & {
  activation_enrollment_id?: string;
  coupon_redeemed?: boolean;
};

function readMetadata(value: unknown): PaymentMetadata {
  return value && typeof value === "object" && !Array.isArray(value)
    ? { ...(value as PaymentMetadata) }
    : {};
}

/**
 * Marks a payment captured and grants / extends the matching enrollment.
 *
 * Cloudflare D1 does not support transactions through Prisma: the D1 adapter
 * silently runs `$transaction` statements one by one. This function is therefore
 * written as an ordered, idempotent state machine so that a crash at any step is
 * repaired by simply calling it again (verify, webhook retry, or the daily
 * reconciliation cron):
 *
 *   1. Grant access first. A new enrollment is keyed by `payment_id` (unique
 *      index, migration 0005), and extending an existing enrollment is a
 *      compare-and-set on its previous `payment_id`, so concurrent callers
 *      (verify + webhook) cannot double-create or double-extend.
 *   2. Mark the payment captured and record the enrollment id in its metadata.
 *      This marker, not `status`, is what makes later calls return early.
 *   3. Consume one coupon redemption with an atomic SQL increment, recorded in
 *      the same metadata so it is never counted twice.
 */
export async function activateEnrollmentTransaction(
  prisma: DbClient,
  params: {
    razorpayOrderId: string;
    razorpayPaymentId: string;
    razorpaySignature?: string | null;
  },
): Promise<{ enrollmentId: string; userId: string; newlyActivated: boolean }> {
  const payment = await prisma.payment.findUnique({
    where: { razorpayOrderId: params.razorpayOrderId },
    include: { package: true },
  });

  if (!payment) {
    throw new PaymentNotFoundError(params.razorpayOrderId);
  }

  const meta = readMetadata(payment.metadataJson);
  if (payment.status === "refunded") {
    throw new Error(`Payment ${payment.id} was refunded; not activating.`);
  }

  // Fully activated already (marker written in step 2).
  if (payment.status === "captured" && meta.activation_enrollment_id) {
    if (payment.couponId && !meta.coupon_redeemed) {
      await redeemCoupon(prisma, payment.id, payment.couponId, meta);
    }
    return {
      enrollmentId: meta.activation_enrollment_id,
      userId: payment.userId,
      newlyActivated: false,
    };
  }

  // Step 1: grant access (idempotent on payment id).
  const enrollmentId = await grantEnrollment(prisma, {
    paymentId: payment.id,
    userId: payment.userId,
    packageId: payment.packageId,
    validityDays: payment.package.validityDays,
  });

  // Step 2: mark captured + write the completion marker.
  // A payment that is "captured" but has no marker was activated by the
  // previous implementation, which already counted its coupon.
  const legacyCaptured = payment.status === "captured";
  const now = new Date();
  meta.activation_enrollment_id = enrollmentId;
  if (legacyCaptured && payment.couponId) meta.coupon_redeemed = true;
  await prisma.payment.update({
    where: { id: payment.id },
    data: {
      razorpayPaymentId: params.razorpayPaymentId,
      razorpaySignature: params.razorpaySignature ?? payment.razorpaySignature,
      status: "captured",
      verifiedAt: payment.verifiedAt ?? now,
      metadataJson: meta as Prisma.InputJsonValue,
    },
  });

  // Step 3: consume the coupon once.
  if (payment.couponId && !meta.coupon_redeemed) {
    await redeemCoupon(prisma, payment.id, payment.couponId, meta);
  }

  return {
    enrollmentId,
    userId: payment.userId,
    newlyActivated: !legacyCaptured,
  };
}

export class PaymentNotFoundError extends Error {
  constructor(orderId: string) {
    super(`Payment order ${orderId} not found`);
    this.name = "PaymentNotFoundError";
  }
}

async function grantEnrollment(
  prisma: DbClient,
  input: {
    paymentId: string;
    userId: string;
    packageId: string;
    validityDays: number | null;
  },
): Promise<string> {
  // Already granted for this payment (earlier attempt or concurrent caller).
  const linked = await prisma.enrollment.findFirst({
    where: { paymentId: input.paymentId },
  });
  if (linked) return linked.id;

  const now = new Date();
  const validityMs = input.validityDays
    ? input.validityDays * 86400 * 1000
    : null;

  const activeExisting = await prisma.enrollment.findFirst({
    where: {
      userId: input.userId,
      packageId: input.packageId,
      status: "active",
      OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
    },
    orderBy: { createdAt: "desc" },
  });

  if (activeExisting) {
    // Renewal: extend from the current expiry. Compare-and-set on the
    // previous payment id so only one concurrent caller applies the extension.
    const expiresAt =
      validityMs && activeExisting.expiresAt
        ? new Date(activeExisting.expiresAt.getTime() + validityMs)
        : null;
    const res = await prisma.enrollment.updateMany({
      where: { id: activeExisting.id, paymentId: activeExisting.paymentId },
      data: { paymentId: input.paymentId, expiresAt },
    });
    if (res.count === 1) return activeExisting.id;
    // Lost the race: the winner linked it to some payment; re-read.
    const after = await prisma.enrollment.findFirst({
      where: { paymentId: input.paymentId },
    });
    if (after) return after.id;
    throw new Error(
      `Concurrent enrollment update for payment ${input.paymentId}; retry.`,
    );
  }

  const enrollmentId = crypto.randomUUID();
  try {
    await prisma.enrollment.create({
      data: {
        id: enrollmentId,
        userId: input.userId,
        packageId: input.packageId,
        paymentId: input.paymentId,
        status: "active",
        startsAt: now,
        expiresAt: validityMs ? new Date(now.getTime() + validityMs) : null,
      },
    });
    return enrollmentId;
  } catch (err) {
    // Unique index on payment_id: a concurrent caller created it first.
    const existing = await prisma.enrollment.findFirst({
      where: { paymentId: input.paymentId },
    });
    if (existing) return existing.id;
    throw err;
  }
}

async function redeemCoupon(
  prisma: DbClient,
  paymentId: string,
  couponId: string,
  meta: PaymentMetadata,
): Promise<void> {
  try {
    // Atomic `redemption_count = redemption_count + 1` (no lost updates).
    await prisma.coupon.update({
      where: { id: couponId },
      data: { redemptionCount: { increment: 1 } },
    });
    meta.coupon_redeemed = true;
    await prisma.payment.update({
      where: { id: paymentId },
      data: { metadataJson: meta as Prisma.InputJsonValue },
    });
  } catch (err) {
    // Access is already granted; a missed count is logged, not fatal.
    console.error("[Payments] Coupon redemption count failed", {
      paymentId,
      couponId,
      err,
    });
  }
}

/**
 * Revokes access granted by a payment and marks it refunded. Access is revoked
 * first so a crash between the two writes can never leave a refunded customer
 * with active access; both writes are idempotent, so callers may simply retry.
 */
export async function revokePaymentAccess(
  prisma: DbClient,
  paymentId: string,
): Promise<void> {
  await prisma.enrollment.updateMany({
    where: { paymentId, status: "active" },
    data: { status: "revoked" },
  });
  const payment = await prisma.payment.findUnique({ where: { id: paymentId } });
  if (!payment || payment.status === "refunded") return;
  await prisma.payment.update({
    where: { id: paymentId },
    data: { status: "refunded", refundedAt: payment.refundedAt ?? new Date() },
  });
}

/**
 * Daily safety net (run from the cron trigger). Finishes activations that were
 * interrupted after access was granted but before the payment was marked
 * captured, and logs captured payments that have no linked access for review.
 */
export async function reconcilePayments(
  prisma: DbClient,
): Promise<{ repaired: number; needsReview: string[] }> {
  let repaired = 0;
  const interrupted = await prisma.enrollment.findMany({
    where: { paymentId: { not: null }, payment: { status: "created" } },
    include: { payment: true },
    take: 100,
  });
  for (const row of interrupted) {
    if (!row.payment) continue;
    try {
      await activateEnrollmentTransaction(prisma, {
        razorpayOrderId: row.payment.razorpayOrderId,
        razorpayPaymentId:
          row.payment.razorpayPaymentId ?? row.payment.razorpayOrderId,
      });
      repaired += 1;
    } catch (err) {
      console.error("[Reconcile] Could not finish activation", {
        paymentId: row.payment.id,
        err,
      });
    }
  }

  const captured = await prisma.payment.findMany({
    where: { status: "captured", enrollments: { none: {} } },
    select: { id: true, metadataJson: true },
    take: 200,
  });
  const needsReview = captured
    .filter((p) => !readMetadata(p.metadataJson).activation_enrollment_id)
    .map((p) => p.id);
  if (needsReview.length > 0) {
    console.warn(
      "[Reconcile] Captured payments with no linked enrollment (review in admin):",
      needsReview,
    );
  }
  return { repaired, needsReview };
}
