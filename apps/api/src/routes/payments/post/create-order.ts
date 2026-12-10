import { Hono } from "hono";
import { createOrderSchema } from "@devashish/shared";
import type { WorkerBindings } from "../../../env";
import { requireApiAuth } from "../../../lib/auth";
import {
  escapeHtml,
  jsonError,
  jsonSuccess,
  sendTransactionalEmail,
} from "../../../lib/http";
import { createRazorpayOrder } from "../../../lib/security";
import { quoteCoupon } from "../../../domains/coupons/coupon.service";
import { activateEnrollmentTransaction } from "../activate-enrollment";

export const paymentsPostCreateOrderRoutes = new Hono<{
  Bindings: WorkerBindings;
}>();

paymentsPostCreateOrderRoutes.post("/create-order", async (c) => {
  const auth = await requireApiAuth(c);
  if (!auth.ok) return auth.response;

  const parsed = createOrderSchema.safeParse(
    await c.req.json().catch(() => null),
  );
  if (!parsed.success) {
    return jsonError(c, "VALIDATION_ERROR", "Invalid package selection.", 400);
  }

  const pkg = await auth.ctx.prisma.package.findFirst({
    where: { id: parsed.data.packageId, isActive: true },
  });
  if (!pkg) {
    return jsonError(c, "PACKAGE_NOT_FOUND", "Package unavailable.", 404);
  }

  const originalPaise = Math.round(Number(pkg.priceInr) * 100);
  if (!Number.isFinite(originalPaise) || originalPaise <= 0) {
    return jsonError(c, "INVALID_PACKAGE_PRICE", "Invalid price.", 400);
  }

  let amountPaise = originalPaise;
  let couponId: string | null = null;
  let couponCode: string | null = null;
  if (parsed.data.couponCode) {
    const quote = await quoteCoupon(auth.ctx.prisma, {
      code: parsed.data.couponCode,
      userId: auth.ctx.user.id,
      packageId: pkg.id,
      priceInr: pkg.priceInr,
    });
    if (!quote.ok) {
      return jsonError(c, quote.code, quote.message, 400);
    }
    amountPaise = quote.finalPaise;
    couponId = quote.coupon.id;
    couponCode = quote.coupon.code;
  }

  const metadataJson = {
    package_name: pkg.name,
    original_amount_paise: originalPaise,
    ...(couponCode ? { coupon_code: couponCode } : {}),
  };

  // 100% coupon: no gateway checkout, activate immediately.
  if (amountPaise === 0) {
    const freeRef = `free_${crypto.randomUUID()}`;
    await auth.ctx.prisma.payment.create({
      data: {
        userId: auth.ctx.user.id,
        packageId: pkg.id,
        razorpayOrderId: freeRef,
        amountPaise: 0,
        currency: "INR",
        status: "created",
        couponId,
        metadataJson,
      },
    });
    const activated = await activateEnrollmentTransaction(auth.ctx.prisma, {
      razorpayOrderId: freeRef,
      razorpayPaymentId: freeRef,
    });
    await sendTransactionalEmail(c.env, {
      to: auth.ctx.user.email,
      subject: "Consultancy Enrollment Unlocked — Devashish Perfumery House",
      html: `<p>Your coupon <strong>${escapeHtml(couponCode ?? "")}</strong> has unlocked <strong>${escapeHtml(pkg.name)}</strong>. Access is now active in your dashboard.</p>`,
    });
    return jsonSuccess(
      c,
      {
        free: true,
        enrollmentId: activated.enrollmentId,
        packageName: pkg.name,
      },
      { status: 201 },
    );
  }

  const keyId = c.env.RAZORPAY_KEY_ID;
  const keySecret = c.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) {
    console.error("[Payments] Missing RAZORPAY_KEY_ID or RAZORPAY_KEY_SECRET.");
    return jsonError(
      c,
      "RAZORPAY_NOT_CONFIGURED",
      "Online payments are temporarily unavailable. Please contact our desk.",
      500,
    );
  }

  try {
    const order = await createRazorpayOrder({
      keyId,
      keySecret,
      amountPaise,
      receipt: `dph_${pkg.id.slice(0, 8)}_${Date.now()}`,
      notes: {
        package_id: pkg.id,
        user_id: auth.ctx.user.id,
        ...(couponCode ? { coupon_code: couponCode } : {}),
      },
    });

    await auth.ctx.prisma.payment.create({
      data: {
        userId: auth.ctx.user.id,
        packageId: pkg.id,
        razorpayOrderId: order.id,
        amountPaise,
        currency: "INR",
        status: "created",
        couponId,
        metadataJson,
      },
    });

    return jsonSuccess(
      c,
      {
        free: false,
        orderId: order.id,
        amountPaise,
        originalPaise,
        currency: "INR",
        keyId,
        packageName: pkg.name,
      },
      { status: 201 },
    );
  } catch (err) {
    console.error("[Payments] Failed to create order:", err);
    return jsonError(
      c,
      "ORDER_CREATION_FAILED",
      "Unable to start checkout right now. Please try again in a moment.",
      500,
    );
  }
});
