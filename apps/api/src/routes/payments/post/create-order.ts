import { Hono } from "hono";
import { createOrderSchema } from "@devashish/shared";
import type { WorkerBindings } from "../../../env";
import { requireApiAuth } from "../../../lib/auth";
import {
  EMAIL_ICONS,
  emailCtaButton,
  escapeHtml,
  getAppBaseUrl,
  jsonError,
  jsonSuccess,
  renderBrandedEmail,
  renderDetailRows,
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
    // Redemptions are only counted when a payment is captured, so also count
    // other users' checkouts still open with this coupon (last 30 minutes).
    // The same user retrying their own checkout is not blocked.
    const pendingElsewhere = await auth.ctx.prisma.payment.count({
      where: {
        couponId: quote.coupon.id,
        status: "created",
        userId: { not: auth.ctx.user.id },
        createdAt: { gt: new Date(Date.now() - 30 * 60 * 1000) },
      },
    });
    if (
      quote.coupon.redemptionCount + pendingElsewhere >=
      quote.coupon.maxRedemptions
    ) {
      return jsonError(
        c,
        "COUPON_IN_USE",
        "This coupon is currently reserved by another checkout. Please try again in 30 minutes.",
        409,
      );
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
    const baseUrl = getAppBaseUrl(c.env);
    await sendTransactionalEmail(c.env, {
      to: auth.ctx.user.email,
      subject: "Consultancy Enrollment Unlocked — Devashish Perfumery House",
      html: renderBrandedEmail({
        preheader: `Your ${pkg.name} consultancy access is now active.`,
        eyebrow: "Membership Active",
        heading: "Consultancy Access Unlocked",
        appUrl: baseUrl,
        bodyHtml: `
          <p style="margin:0 0 14px 0">Dear ${escapeHtml(auth.ctx.user.name || "Partner")},</p>
          <p style="margin:0 0 16px 0;color:#475569">
            <span style="vertical-align:middle;margin-right:6px">${EMAIL_ICONS.checkCircle}</span>
            Your coupon has been redeemed and your consultancy membership is now active.
          </p>
          ${renderDetailRows([
            { label: "Plan", value: pkg.name },
            { label: "Coupon Applied", value: couponCode ?? "-" },
            { label: "Amount Paid", value: "INR 0 (100% Off)" },
          ])}
          ${emailCtaButton(`${baseUrl}/consultancy/dashboard/suppliers`, "Open Subscriber Portal")}
        `,
      }),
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
