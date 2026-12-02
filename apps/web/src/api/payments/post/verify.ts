import { apiFetch } from "@/lib/api";

export interface VerifyPaymentInput {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

export async function verifyPaymentOrder(payload: VerifyPaymentInput) {
  const { data } = await apiFetch<{ verified: boolean; enrollmentId: string }>(
    "/api/payments/verify",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
  );
  return data;
}
