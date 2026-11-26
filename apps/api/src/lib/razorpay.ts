const encoder = new TextEncoder();

function hexToBytes(hex: string): Uint8Array | null {
  const clean = hex.trim().toLowerCase();
  if (
    clean.length === 0 ||
    clean.length % 2 !== 0 ||
    !/^[0-9a-f]+$/.test(clean)
  ) {
    return null;
  }
  const bytes = new Uint8Array(clean.length / 2);
  for (let i = 0; i < clean.length; i += 2) {
    bytes[i / 2] = parseInt(clean.slice(i, i + 2), 16);
  }
  return bytes;
}

async function verifyHmacHex(
  payload: string,
  signatureHex: string,
  secret: string,
): Promise<boolean> {
  if (!secret || !signatureHex) return false;
  const sigBytes = hexToBytes(signatureHex);
  if (!sigBytes) return false;

  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["verify"],
  );

  const sigBuffer = new ArrayBuffer(sigBytes.byteLength);
  new Uint8Array(sigBuffer).set(sigBytes);

  return crypto.subtle.verify("HMAC", key, sigBuffer, encoder.encode(payload));
}

export async function verifyRazorpayPaymentSignature(params: {
  orderId: string;
  paymentId: string;
  signature: string;
  secret: string;
}): Promise<boolean> {
  return verifyHmacHex(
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
  return verifyHmacHex(params.rawBody, params.signature, params.webhookSecret);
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
}): Promise<{ id: string; amount: number; currency: string }> {
  const basicAuth = btoa(`${params.keyId}:${params.keySecret}`);
  const res = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      Authorization: `Basic ${basicAuth}`,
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

  return (await res.json()) as { id: string; amount: number; currency: string };
}

export async function refundRazorpayPayment(params: {
  keyId: string;
  keySecret: string;
  paymentId: string;
  amountPaise: number;
}): Promise<void> {
  const basicAuth = btoa(`${params.keyId}:${params.keySecret}`);
  const res = await fetch(
    `https://api.razorpay.com/v1/payments/${params.paymentId}/refund`,
    {
      method: "POST",
      headers: {
        Authorization: `Basic ${basicAuth}`,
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
