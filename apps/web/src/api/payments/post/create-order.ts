import { apiFetch } from "@/lib/api";

export interface RazorpayOrderPayload {
  orderId: string;
  amountPaise: number;
  currency: string;
  keyId: string;
  packageName?: string;
}

export async function createPaymentOrder(
  packageId: string,
): Promise<RazorpayOrderPayload> {
  const { data } = await apiFetch<RazorpayOrderPayload>(
    "/api/payments/create-order",
    {
      method: "POST",
      body: JSON.stringify({ packageId }),
    },
  );
  return data;
}
