import { z } from "zod";

export const userRoleSchema = z.enum(["student", "admin", "super_admin"]);
export const userStatusSchema = z.enum(["active", "suspended"]);
export const productStatusSchema = z.enum(["draft", "published", "archived"]);
export const enquiryStatusSchema = z.enum([
  "new",
  "contacted",
  "quoted",
  "won",
  "lost",
]);
export const enrollmentStatusSchema = z.enum(["active", "expired", "revoked"]);
export const resourceTypeSchema = z.enum([
  "pdf",
  "spreadsheet",
  "video",
  "link",
]);
export const liveClassStatusSchema = z.enum([
  "scheduled",
  "live",
  "completed",
  "cancelled",
]);
export const bookingStatusSchema = z.enum([
  "pending",
  "confirmed",
  "completed",
  "cancelled",
]);
export const navVerticalSchema = z.enum(["main", "consultancy", "footer"]);
export const mediaTypeSchema = z.enum(["image", "video"]);

export const BUSINESS_TYPES = [
  "Agarbatti Manufacturer",
  "Attar & Fine Fragrance Brand",
  "Dhoop / Incense Cones",
  "Cosmetics & Personal Care",
  "Candles & Home Fragrance",
  "Detergent & Soap Manufacturer",
  "Wholesale Fragrance Trader",
  "Other Industrial Buyer",
] as const;

export function sanitizeRedirectPath(
  nextPath: string | null | undefined,
  fallback = "/consultancy/dashboard",
): string {
  if (!nextPath) return fallback;
  const trimmed = nextPath.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) {
    return fallback;
  }
  if (trimmed.includes("\\") || /[\r\n]/.test(trimmed)) {
    return fallback;
  }
  return trimmed;
}
