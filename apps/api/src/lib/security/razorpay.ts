import type { RazorpayOrderResult } from "../../types";
import { verifyHmacSha256Hex } from "./crypto";

export async function verifyRazorpayPaymentSignature(params: {
  orderId: string;
  paymentId: string;
  signature: string;
  secret: string;
}): Promise<boolean> {
  return verifyHmacSha256Hex(
    `${params.orderId}|${params.paymentId}`,
    params.signature,
    params.secret,
  );
}

export async function verifyRazorpayWebhookSignature(params: {
  rawBody: string;
  signature: string;
  webhookSecret: string;
}): Promise<boolean> {
  return verifyHmacSha256Hex(
    params.rawBody,
    params.signature,
    params.webhookSecret,
  );
}

function buildBasicAuth(keyId: string, keySecret: string): string {
  return `Basic ${btoa(`${keyId}:${keySecret}`)}`;
}

/**
 * Creates a Razorpay order via REST API using native Cloudflare Workers fetch.
 */
export async function createRazorpayOrder(params: {
  keyId: string;
  keySecret: string;
  amountPaise: number;
  receipt: string;
  notes?: Record<string, string>;
}): Promise<RazorpayOrderResult> {
  const res = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      Authorization: buildBasicAuth(params.keyId, params.keySecret),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount: params.amountPaise,
      currency: "INR",
      receipt: params.receipt,
      notes: params.notes ?? {},
    }),
  });

  if (!res.ok) {
    const errBody = await res.text();
    throw new Error(`Razorpay order creation failed: ${errBody}`);
  }

  return (await res.json()) as RazorpayOrderResult;
}

export async function refundRazorpayPayment(params: {
  keyId: string;
  keySecret: string;
  paymentId: string;
  amountPaise: number;
}): Promise<void> {
  const res = await fetch(
    `https://api.razorpay.com/v1/payments/${params.paymentId}/refund`,
    {
      method: "POST",
      headers: {
        Authorization: buildBasicAuth(params.keyId, params.keySecret),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ amount: params.amountPaise }),
    },
  );

  if (!res.ok) {
    const errBody = await res.text();
    throw new Error(`Razorpay refund failed: ${errBody}`);
  }
}
