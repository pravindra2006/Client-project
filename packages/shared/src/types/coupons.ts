export type CouponDiscountType = "percent" | "flat";

export interface CouponDto {
  id: string;
  code: string;
  description: string | null;
  discountType: CouponDiscountType;
  discountValue: number;
  assignedUserId: string | null;
  assignedUserEmail: string | null;
  assignedUserName: string | null;
  packageId: string | null;
  packageName: string | null;
  maxRedemptions: number;
  redemptionCount: number;
  expiresAt: string | null;
  isActive: boolean;
  emailSentAt: string | null;
  createdAt: string;
}

export interface AdminCouponsPayload {
  coupons: CouponDto[];
  users: Array<{
    id: string;
    name: string;
    email: string;
    hasPlan: boolean;
    planReminderSentAt: string | null;
    createdAt: string;
  }>;
  packages: Array<{ id: string; name: string; priceInr: number }>;
}

export interface CouponQuoteDto {
  code: string;
  originalPaise: number;
  discountPaise: number;
  finalPaise: number;
  description: string | null;
}
