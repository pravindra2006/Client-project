import { Hono } from "hono";
import { createOrderSchema } from "@devashish/shared";
import type { WorkerBindings } from "../../../env";
import { requireApiAuth } from "../../../lib/auth";
import { jsonError, jsonSuccess } from "../../../lib/http";
import { createRazorpayOrder } from "../../../lib/security";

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
    console.error("[Payments] Failed to create order:", err);
    return jsonError(
      c,
      "ORDER_CREATION_FAILED",
      "Unable to start checkout right now. Please try again in a moment.",
      500,
    );
  }
});
