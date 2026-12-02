import { Hono } from "hono";
import { z } from "zod";
import type { WorkerBindings } from "../../../env";
import { requireApiAuth } from "../../../lib/auth";
import {
  escapeHtml,
  jsonError,
  jsonSuccess,
  sendTransactionalEmail,
} from "../../../lib/http";
import { verifyRazorpayPaymentSignature } from "../../../lib/security";
import { activateEnrollmentTransaction } from "../activate-enrollment";

const verifySchema = z.object({
  razorpay_order_id: z.string().min(5),
  razorpay_payment_id: z.string().min(5),
  razorpay_signature: z.string().min(10),
});

export const paymentsPostVerifyRoutes = new Hono<{
  Bindings: WorkerBindings;
}>();

paymentsPostVerifyRoutes.post("/verify", async (c) => {
  const auth = await requireApiAuth(c);
  if (!auth.ok) return auth.response;

  const parsed = verifySchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return jsonError(c, "VALIDATION_ERROR", "Invalid verify payload.", 400);
  }

  const keySecret = c.env.RAZORPAY_KEY_SECRET;
  if (!keySecret) {
    console.error("[Payments] Missing RAZORPAY_KEY_SECRET during verify.");
    return jsonError(
      c,
      "RAZORPAY_NOT_CONFIGURED",
      "Payment verification is temporarily unavailable. Please contact support.",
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
    html: `<p>Your payment for order <strong>${escapeHtml(parsed.data.razorpay_order_id)}</strong> is verified. Access is now unlocked.</p>`,
  });

  return jsonSuccess(c, {
    verified: true,
    enrollmentId: result.enrollmentId,
  });
});
