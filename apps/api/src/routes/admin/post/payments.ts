import { Hono } from "hono";
import { paymentRefundSchema } from "@devashish/shared";
import type { WorkerBindings } from "../../../env";
import { requireApiAdmin } from "../../../lib/auth";
import {
  getClientIp,
  jsonError,
  jsonSuccess,
  recordAdminActivity,
} from "../../../lib/http";
import { isPreviewAuthEnabled } from "../../../lib/preview";
import { refundRazorpayPayment } from "../../../lib/security";

export const adminPaymentsPostRoute = new Hono<{ Bindings: WorkerBindings }>();

adminPaymentsPostRoute.post("/payments", async (c) => {
  const auth = await requireApiAdmin(c, "/api/admin/payments");
  if (!auth.ok) return auth.response;

  const parsed = paymentRefundSchema.safeParse(
    await c.req.json().catch(() => null),
  );
  if (!parsed.success) {
    return jsonError(
      c,
      "VALIDATION_ERROR",
      "Please select a valid payment record.",
      400,
    );
  }

  const payment = await auth.ctx.prisma.payment.findUnique({
    where: { id: parsed.data.paymentId },
  });
  if (!payment) {
    return jsonError(c, "NOT_FOUND", "Payment record not found.", 404);
  }
  if (payment.status !== "captured") {
    return jsonError(
      c,
      "INVALID_PAYMENT_STATE",
      "Only completed payments can be refunded.",
      400,
    );
  }
  if (payment.amountPaise <= 0 || payment.razorpayOrderId.startsWith("free_")) {
    return jsonError(
      c,
      "FREE_PAYMENT_NOT_REFUNDABLE",
      "Free coupon activations cannot be refunded. Revoke the enrollment from Members & Access instead.",
      400,
    );
  }

  if (!isPreviewAuthEnabled(c.env)) {
    if (!payment.razorpayPaymentId) {
      return jsonError(
        c,
        "MISSING_RAZORPAY_PAYMENT_ID",
        "This payment does not have a gateway transaction reference for an online refund.",
        400,
      );
    }
    if (!c.env.RAZORPAY_KEY_ID || !c.env.RAZORPAY_KEY_SECRET) {
      console.error("[Admin Refund] Missing Razorpay API credentials.");
      return jsonError(
        c,
        "RAZORPAY_NOT_CONFIGURED",
        "Online refund service is currently unavailable. Check payment gateway settings.",
        503,
      );
    }
    await refundRazorpayPayment({
      keyId: c.env.RAZORPAY_KEY_ID,
      keySecret: c.env.RAZORPAY_KEY_SECRET,
      paymentId: payment.razorpayPaymentId,
      amountPaise: payment.amountPaise,
    });
  }

  await auth.ctx.prisma.$transaction([
    auth.ctx.prisma.payment.update({
      where: { id: payment.id },
      data: { status: "refunded", refundedAt: new Date() },
    }),
    auth.ctx.prisma.enrollment.updateMany({
      where: { paymentId: payment.id, status: "active" },
      data: { status: "revoked" },
    }),
  ]);

  await recordAdminActivity(auth.ctx.prisma, {
    actorId: auth.ctx.user.id,
    action: "ADMIN_REFUND_AND_REVOKE",
    entityType: "payments",
    entityId: payment.id,
    ipAddress: getClientIp(c),
  });

  return jsonSuccess(c, { refunded: true, paymentId: payment.id });
});
