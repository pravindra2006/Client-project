import type { DbClient } from "../../db/prisma";

/**
 * Marks a payment captured and grants / extends the matching enrollment.
 *
 * Cloudflare D1 does not support interactive transactions, so reads happen first
 * and all writes are committed together as a single batch (`$transaction([...])`).
 * The function is idempotent: a payment that is already captured with an
 * enrollment returns that enrollment without writing again.
 */
export async function activateEnrollmentTransaction(
  prisma: DbClient,
  params: {
    razorpayOrderId: string;
    razorpayPaymentId: string;
    razorpaySignature?: string | null;
  },
): Promise<{ enrollmentId: string; userId: string }> {
  const payment = await prisma.payment.findUnique({
    where: { razorpayOrderId: params.razorpayOrderId },
    include: { package: true },
  });

  if (!payment) {
    throw new Error(`Payment order ${params.razorpayOrderId} not found`);
  }

  if (payment.status === "captured") {
    const existing = await prisma.enrollment.findFirst({
      where: { paymentId: payment.id },
    });
    if (existing) {
      return { enrollmentId: existing.id, userId: payment.userId };
    }
  }

  const now = new Date();
  const validityDays = payment.package.validityDays;

  const [activeExisting, coupon] = await Promise.all([
    prisma.enrollment.findFirst({
      where: {
        userId: payment.userId,
        packageId: payment.packageId,
        status: "active",
        OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
      },
      orderBy: { createdAt: "desc" },
    }),
    // First capture of a coupon-backed payment consumes one redemption.
    payment.couponId && payment.status !== "captured"
      ? prisma.coupon.findUnique({ where: { id: payment.couponId } })
      : Promise.resolve(null),
  ]);

  const enrollmentId = activeExisting?.id ?? crypto.randomUUID();

  const writes = [
    prisma.payment.update({
      where: { id: payment.id },
      data: {
        razorpayPaymentId: params.razorpayPaymentId,
        razorpaySignature:
          params.razorpaySignature ?? payment.razorpaySignature,
        status: "captured",
        verifiedAt: payment.verifiedAt ?? now,
      },
    }),
    activeExisting
      ? prisma.enrollment.update({
          where: { id: activeExisting.id },
          data: {
            paymentId: payment.id,
            expiresAt:
              validityDays && activeExisting.expiresAt
                ? new Date(
                    activeExisting.expiresAt.getTime() +
                      validityDays * 86400 * 1000,
                  )
                : null,
          },
        })
      : prisma.enrollment.create({
          data: {
            id: enrollmentId,
            userId: payment.userId,
            packageId: payment.packageId,
            paymentId: payment.id,
            status: "active",
            startsAt: now,
            expiresAt: validityDays
              ? new Date(now.getTime() + validityDays * 86400 * 1000)
              : null,
          },
        }),
    ...(coupon
      ? [
          prisma.coupon.update({
            where: { id: coupon.id },
            data: { redemptionCount: coupon.redemptionCount + 1 },
          }),
        ]
      : []),
  ];

  await prisma.$transaction(writes);

  return { enrollmentId, userId: payment.userId };
}
