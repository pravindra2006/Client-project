import type { AdminCouponsPayload, CouponDto } from "@devashish/shared";
import { apiFetch } from "@/lib/api";

export interface CreateCouponInput {
  code?: string;
  description?: string;
  discountType: "percent" | "flat";
  discountValue: number;
  assignedUserId?: string | null;
  packageId?: string | null;
  maxRedemptions: number;
  validForDays?: number | null;
  sendEmail: boolean;
}

export async function fetchAdminCoupons(): Promise<AdminCouponsPayload> {
  const { data } = await apiFetch<AdminCouponsPayload>("/api/admin/coupons");
  return data;
}

export async function createAdminCoupon(input: CreateCouponInput) {
  const { data } = await apiFetch<{
    coupon: CouponDto;
    emailError: string | null;
  }>("/api/admin/coupons", { method: "POST", body: JSON.stringify(input) });
  return data;
}

export async function setAdminCouponActive(
  couponId: string,
  isActive: boolean,
) {
  const { data } = await apiFetch<{ coupon: CouponDto }>("/api/admin/coupons", {
    method: "PATCH",
    body: JSON.stringify({ couponId, isActive }),
  });
  return data;
}

export async function emailAdminCoupon(couponId: string) {
  const { data } = await apiFetch<{ coupon: CouponDto }>(
    `/api/admin/coupons/${encodeURIComponent(couponId)}/email`,
    { method: "POST" },
  );
  return data;
}

export async function deleteAdminCoupon(couponId: string) {
  const { data } = await apiFetch(
    `/api/admin/coupons?id=${encodeURIComponent(couponId)}`,
    { method: "DELETE" },
  );
  return data;
}

export async function runAdminPlanReminders() {
  const { data } = await apiFetch<{
    candidates: number;
    sent: number;
    skipped: number;
    failed: number;
  }>("/api/admin/plan-reminders/run", { method: "POST" });
  return data;
}
