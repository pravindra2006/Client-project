import { Hono } from "hono";
import { couponQuoteSchema, type CouponQuoteDto } from "@devashish/shared";
import type { WorkerBindings } from "../../../env";
import { requireApiAuth } from "../../../lib/auth";
import { jsonError, jsonSuccess } from "../../../lib/http";
import { quoteCoupon } from "../../../domains/coupons/coupon.service";

export const paymentsPostQuoteCouponRoutes = new Hono<{
  Bindings: WorkerBindings;
}>();

/** Lets the checkout preview a coupon's discount before opening Razorpay. */
paymentsPostQuoteCouponRoutes.post("/quote-coupon", async (c) => {
  const auth = await requireApiAuth(c);
  if (!auth.ok) return auth.response;

  const parsed = couponQuoteSchema.safeParse(
    await c.req.json().catch(() => null),
  );
  if (!parsed.success) {
    return jsonError(
      c,
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Enter a valid coupon code.",
      400,
    );
  }

  const pkg = await auth.ctx.prisma.package.findFirst({
    where: { id: parsed.data.packageId, isActive: true },
  });
  if (!pkg) {
    return jsonError(c, "PACKAGE_NOT_FOUND", "Package unavailable.", 404);
  }

  const quote = await quoteCoupon(auth.ctx.prisma, {
    code: parsed.data.couponCode,
    userId: auth.ctx.user.id,
    packageId: pkg.id,
    priceInr: pkg.priceInr,
  });
  if (!quote.ok) {
    return jsonError(c, quote.code, quote.message, 400);
  }

  const payload: CouponQuoteDto = {
    code: quote.coupon.code,
    originalPaise: quote.originalPaise,
    discountPaise: quote.discountPaise,
    finalPaise: quote.finalPaise,
    description: quote.coupon.description,
  };
  return jsonSuccess(c, payload);
});
