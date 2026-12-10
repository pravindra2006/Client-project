import type { CouponQuoteDto } from "@devashish/shared";
import { apiFetch } from "@/lib/api";

export interface RazorpayOrderPayload {
  free: false;
  orderId: string;
  amountPaise: number;
  originalPaise: number;
  currency: string;
  keyId: string;
  packageName?: string;
}

export interface FreeEnrollmentPayload {
  free: true;
  enrollmentId: string;
  packageName?: string;
}

export async function createPaymentOrder(
  packageId: string,
  couponCode?: string,
): Promise<RazorpayOrderPayload | FreeEnrollmentPayload> {
  const { data } = await apiFetch<RazorpayOrderPayload | FreeEnrollmentPayload>(
    "/api/payments/create-order",
    {
      method: "POST",
      body: JSON.stringify(
        couponCode ? { packageId, couponCode } : { packageId },
      ),
    },
  );
  return data;
}

export async function quoteCoupon(
  packageId: string,
  couponCode: string,
): Promise<CouponQuoteDto> {
  const { data } = await apiFetch<CouponQuoteDto>(
    "/api/payments/quote-coupon",
    {
      method: "POST",
      body: JSON.stringify({ packageId, couponCode }),
    },
  );
  return data;
}
