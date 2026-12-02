export type UserRole = "student" | "admin" | "super_admin";
export type UserStatus = "active" | "suspended";
export type ProductStatus = "draft" | "published" | "archived";
export type EnquiryStatus = "new" | "contacted" | "quoted" | "won" | "lost";
export type EnrollmentStatus = "active" | "expired" | "revoked";
export type PaymentStatus =
  "created" | "authorized" | "captured" | "failed" | "refunded";
export type ResourceType = "pdf" | "spreadsheet" | "video" | "link";
export type LiveClassStatus = "scheduled" | "live" | "completed" | "cancelled";
export type BookingStatus = "pending" | "confirmed" | "completed" | "cancelled";
export type NavVertical = "main" | "consultancy" | "footer";
export type MediaType = "image" | "video";

export interface ApiSuccessResponse<T, M = Record<string, unknown>> {
  success: true;
  data: T;
  meta?: M;
}

export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
  };
}

export type ApiResponse<T, M = Record<string, unknown>> =
  ApiSuccessResponse<T, M> | ApiErrorResponse;

export interface PaginatedMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface WhatsAppProductContext {
  name: string;
  sku: string;
  moq?: string | null;
  quantity?: string | null;
}
