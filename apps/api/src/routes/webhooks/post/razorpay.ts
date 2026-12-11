import { Hono } from "hono";
import type { WorkerBindings } from "../../../env";
import type { Prisma } from "../../../generated/prisma/client";
import { getDbClientFromEnv } from "../../../lib/auth";
import { jsonError, jsonSuccess } from "../../../lib/http";
import { verifyRazorpayWebhookSignature } from "../../../lib/security";
import type { RazorpayWebhookPayload } from "../../../types";
import {
  activateEnrollmentTransaction,
  revokePaymentAccess,
} from "../../payments";

export const webhooksPostRazorpayRoutes = new Hono<{
  Bindings: WorkerBindings;
}>();

webhooksPostRazorpayRoutes.post("/razorpay", async (c) => {
  const webhookSecret = c.env.RAZORPAY_WEBHOOK_SECRET;
  if (!webhookSecret) {
    return jsonError(
      c,
      "WEBHOOK_NOT_CONFIGURED",
      "Missing RAZORPAY_WEBHOOK_SECRET.",
      500,
    );
  }

  const signature = c.req.header("x-razorpay-signature") ?? "";
  const rawBody = await c.req.text();

  const valid = await verifyRazorpayWebhookSignature({
    rawBody,
    signature,
    webhookSecret,
  });

  if (!valid) {
    return jsonError(
      c,
      "INVALID_WEBHOOK_SIGNATURE",
      "Webhook signature verification failed.",
      401,
    );
  }

  let parsed: RazorpayWebhookPayload;
  try {
    parsed = JSON.parse(rawBody) as RazorpayWebhookPayload;
  } catch {
    return jsonError(c, "INVALID_JSON", "Malformed webhook JSON.", 400);
  }

  const prisma = getDbClientFromEnv(c.env);
  if (!prisma) {
    return jsonError(
      c,
      "DATABASE_NOT_CONFIGURED",
      "Database binding is not configured.",
      503,
    );
  }

  const eventType = parsed.event ?? "unknown";
  const paymentEntity = parsed.payload?.payment?.entity;
  const refundEntity = parsed.payload?.refund?.entity;
  const derivedEventId =
    c.req.header("x-razorpay-event-id") ||
    `${eventType}:${paymentEntity?.id ?? refundEntity?.id ?? "unknown"}:${paymentEntity?.order_id ?? ""}`;

  // Check idempotent deduplication before processing
  const existing = await prisma.webhookEvent.findUnique({
    where: { eventId: derivedEventId },
  });
  if (existing) {
    return jsonSuccess(c, { received: true, deduplicated: true });
  }

  // Execute business state transitions first so transient failures can be retried.
  // Each transition is idempotent, so a redelivered event is safe.
  if (
    eventType === "payment.captured" &&
    paymentEntity?.order_id &&
    paymentEntity?.id
  ) {
    const payment = await prisma.payment.findUnique({
      where: { razorpayOrderId: paymentEntity.order_id },
    });
    if (!payment) {
      // Not one of our orders (or created outside this app). Acknowledge so
      // Razorpay stops retrying, and keep a log line for investigation.
      console.error("[Webhook] payment.captured for unknown order", {
        orderId: paymentEntity.order_id,
        paymentId: paymentEntity.id,
      });
    } else if (
      (typeof paymentEntity.amount === "number" &&
        paymentEntity.amount !== payment.amountPaise) ||
      (paymentEntity.currency && paymentEntity.currency !== payment.currency)
    ) {
      console.error(
        "[Webhook] Captured amount/currency mismatch; not activating",
        {
          orderId: paymentEntity.order_id,
          expectedPaise: payment.amountPaise,
          receivedPaise: paymentEntity.amount,
          currency: paymentEntity.currency,
        },
      );
    } else if (payment.status !== "refunded") {
      await activateEnrollmentTransaction(prisma, {
        razorpayOrderId: paymentEntity.order_id,
        razorpayPaymentId: paymentEntity.id,
        razorpaySignature: null,
      });
    }
  } else if (eventType === "refund.processed") {
    const paymentId = refundEntity?.payment_id ?? paymentEntity?.id ?? null;
    const orderId = paymentEntity?.order_id ?? null;

    if (paymentId || orderId) {
      const payment = await prisma.payment.findFirst({
        where: {
          OR: [
            ...(orderId ? [{ razorpayOrderId: orderId }] : []),
            ...(paymentId ? [{ razorpayPaymentId: paymentId }] : []),
          ],
        },
      });
      if (payment) {
        await revokePaymentAccess(prisma, payment.id);
      }
    }
  }

  try {
    await prisma.webhookEvent.create({
      data: {
        eventId: derivedEventId,
        eventType,
        payload: parsed as unknown as Prisma.InputJsonValue,
      },
    });
  } catch (err) {
    // Handle concurrent duplicate delivery via unique constraint
    const code = (err as { code?: string })?.code;
    if (code === "P2002") {
      return jsonSuccess(c, { received: true, deduplicated: true });
    }
    throw err;
  }

  return jsonSuccess(c, { received: true, eventType });
});
