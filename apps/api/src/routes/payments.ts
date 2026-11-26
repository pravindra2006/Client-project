import { Hono } from "hono";
import { z } from "zod";
import type { WorkerBindings } from "../env";
import type { DbClient } from "../db/prisma";
import { sendTransactionalEmail } from "../lib/email";
import { requireApiAuth } from "../lib/guards";
import {
  createRazorpayOrder,
  verifyRazorpayPaymentSignature,
} from "../lib/razorpay";
import { jsonError, jsonSuccess } from "../lib/response";

export const paymentsRoutes = new Hono<{ Bindings: WorkerBindings }>();

export async function activateEnrollmentTransaction(
  prisma: DbClient,
  params: {
    razorpayOrderId: string;
    razorpayPaymentId: string;
    razorpaySignature?: string | null;
  },
): Promise<{ enrollmentId: string; userId: string }> {
  return prisma.$transaction(async (tx) => {
    const payment = await tx.payment.findUnique({
      where: { razorpayOrderId: params.razorpayOrderId },
      include: { package: true },
    });

    if (!payment) {
      throw new Error(`Payment order ${params.razorpayOrderId} not found`);
    }

    if (payment.status === "captured") {
      const existing = await tx.enrollment.findFirst({
        where: { paymentId: payment.id },
      });
      if (existing) {
        return { enrollmentId: existing.id, userId: payment.userId };
      }
    }

    await tx.payment.update({
      where: { id: payment.id },
      data: {
        razorpayPaymentId: params.razorpayPaymentId,
        razorpaySignature:
          params.razorpaySignature ?? payment.razorpaySignature,
        status: "captured",
        verifiedAt: payment.verifiedAt ?? new Date(),
      },
    });

    const validityDays = payment.package.validityDays;
    const now = new Date();

    const activeExisting = await tx.enrollment.findFirst({
      where: {
        userId: payment.userId,
        packageId: payment.packageId,
        status: "active",
        OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
      },
      orderBy: { createdAt: "desc" },
    });

    if (activeExisting) {
      let nextExpiry: Date | null = null;
      if (validityDays && activeExisting.expiresAt) {
        nextExpiry = new Date(
          activeExisting.expiresAt.getTime() + validityDays * 86400 * 1000,
        );
      } else if (validityDays && !activeExisting.expiresAt) {
        nextExpiry = null;
      }

      const updated = await tx.enrollment.update({
        where: { id: activeExisting.id },
        data: {
          paymentId: payment.id,
          expiresAt: nextExpiry,
        },
      });
      return { enrollmentId: updated.id, userId: payment.userId };
    }

    const expiresAt = validityDays
      ? new Date(now.getTime() + validityDays * 86400 * 1000)
      : null;

    const created = await tx.enrollment.create({
      data: {
        userId: payment.userId,
        packageId: payment.packageId,
        paymentId: payment.id,
        status: "active",
        startsAt: now,
        expiresAt,
      },
    });

    return { enrollmentId: created.id, userId: payment.userId };
  });
}

const createOrderSchema = z.object({
  packageId: z.string().uuid(),
});

paymentsRoutes.post("/create-order", async (c) => {
  const auth = await requireApiAuth(c);
  if (!auth.ok) return auth.response;

  const parsed = createOrderSchema.safeParse(
    await c.req.json().catch(() => null),
  );
  if (!parsed.success) {
    return jsonError(c, "VALIDATION_ERROR", "Invalid package selection.", 400);
  }

  const keyId = c.env.RAZORPAY_KEY_ID;
  const keySecret = c.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) {
    return jsonError(
      c,
      "RAZORPAY_NOT_CONFIGURED",
      "Razorpay keys are not configured on Worker.",
      500,
    );
  }

  const pkg = await auth.ctx.prisma.package.findFirst({
    where: { id: parsed.data.packageId, isActive: true },
  });
  if (!pkg) {
    return jsonError(c, "PACKAGE_NOT_FOUND", "Package unavailable.", 404);
  }

  const amountPaise = Math.round(Number(pkg.priceInr) * 100);
  if (!Number.isFinite(amountPaise) || amountPaise <= 0) {
    return jsonError(c, "INVALID_PACKAGE_PRICE", "Invalid price.", 400);
  }

  try {
    const order = await createRazorpayOrder({
      keyId,
      keySecret,
      amountPaise,
      receipt: `dph_${pkg.id.slice(0, 8)}_${Date.now()}`,
      notes: { package_id: pkg.id, user_id: auth.ctx.user.id },
    });

    await auth.ctx.prisma.payment.create({
      data: {
        userId: auth.ctx.user.id,
        packageId: pkg.id,
        razorpayOrderId: order.id,
        amountPaise,
        currency: "INR",
        status: "created",
        metadataJson: { package_name: pkg.name },
      },
    });

    return jsonSuccess(
      c,
      {
        orderId: order.id,
        amountPaise,
        currency: "INR",
        keyId,
        packageName: pkg.name,
      },
      { status: 201 },
    );
  } catch (err) {
    return jsonError(
      c,
      "ORDER_CREATION_FAILED",
      err instanceof Error ? err.message : "Failed to create Razorpay order.",
      500,
    );
  }
});

const verifySchema = z.object({
  razorpay_order_id: z.string().min(5),
  razorpay_payment_id: z.string().min(5),
  razorpay_signature: z.string().min(10),
});

paymentsRoutes.post("/verify", async (c) => {
  const auth = await requireApiAuth(c);
  if (!auth.ok) return auth.response;

  const parsed = verifySchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return jsonError(c, "VALIDATION_ERROR", "Invalid verify payload.", 400);
  }

  const keySecret = c.env.RAZORPAY_KEY_SECRET;
  if (!keySecret) {
    return jsonError(
      c,
      "RAZORPAY_NOT_CONFIGURED",
      "Missing RAZORPAY_KEY_SECRET.",
      500,
    );
  }

  const payment = await auth.ctx.prisma.payment.findUnique({
    where: { razorpayOrderId: parsed.data.razorpay_order_id },
  });

  if (!payment || payment.userId !== auth.ctx.user.id) {
    return jsonError(c, "ORDER_NOT_FOUND", "Payment order not found.", 404);
  }

  const valid = await verifyRazorpayPaymentSignature({
    orderId: parsed.data.razorpay_order_id,
    paymentId: parsed.data.razorpay_payment_id,
    signature: parsed.data.razorpay_signature,
    secret: keySecret,
  });

  if (!valid) {
    if (payment.status === "created") {
      await auth.ctx.prisma.payment.update({
        where: { id: payment.id },
        data: { status: "failed" },
      });
    }
    return jsonError(
      c,
      "INVALID_PAYMENT_SIGNATURE",
      "Payment cryptographic verification failed.",
      400,
    );
  }

  const result = await activateEnrollmentTransaction(auth.ctx.prisma, {
    razorpayOrderId: parsed.data.razorpay_order_id,
    razorpayPaymentId: parsed.data.razorpay_payment_id,
    razorpaySignature: parsed.data.razorpay_signature,
  });

  await sendTransactionalEmail(c.env, {
    to: auth.ctx.user.email,
    subject: "Consultancy Enrollment Unlocked — Devashish Perfumery House",
    html: `<p>Your payment for order <strong>${parsed.data.razorpay_order_id}</strong> is verified. Access is now unlocked.</p>`,
  });

  return jsonSuccess(c, {
    verified: true,
    enrollmentId: result.enrollmentId,
  });
});
