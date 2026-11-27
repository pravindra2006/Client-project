import { z } from "zod";

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .email("Please enter a valid email address.")
    .max(254),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(128),
});

export type LoginInput = z.infer<typeof loginSchema>;

export const registerSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, "Full name must be at least 2 characters.")
      .max(120),
    email: z
      .string()
      .trim()
      .email("Please enter a valid email address.")
      .max(254),
    phone: z
      .string()
      .trim()
      .regex(
        /^[+]?[0-9\s-]{10,16}$/,
        "Please enter a valid 10-15 digit phone number.",
      ),
    companyName: z.string().trim().max(160).optional().or(z.literal("")),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters.")
      .max(128),
    confirmPassword: z.string().min(8).max(128),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export type RegisterInput = z.infer<typeof registerSchema>;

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

export const productFilterSchema = z.object({
  q: z.string().trim().max(120).optional().default(""),
  category: z.string().trim().max(100).optional().default(""),
  family: z.string().trim().max(100).optional().default(""),
  industry: z.string().trim().max(100).optional().default(""),
  moq: z.string().trim().max(80).optional().default(""),
  featured: z.enum(["true", "false"]).optional(),
  sort: z
    .enum([
      "featured",
      "name_asc",
      "name_desc",
      "price_asc",
      "price_desc",
      "newest",
    ])
    .optional()
    .default("featured"),
  page: z.coerce.number().int().min(1).max(500).optional().default(1),
  limit: z.coerce.number().int().min(1).max(150).optional().default(12),
});

export type ProductFilterInput = z.infer<typeof productFilterSchema>;

export const enquiryProductItemSchema = z.object({
  productId: z.string().trim().max(80).optional(),
  name: z.string().trim().min(1).max(160),
  sku: z.string().trim().max(80).optional(),
  moq: z.string().trim().max(80).optional(),
  packaging: z.string().trim().max(80).optional(),
  quantity: z.string().trim().max(80).optional(),
});

export const enquiryFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters.")
    .max(120),
  companyName: z
    .string()
    .trim()
    .min(2, "Company or business name is required.")
    .max(160),
  businessType: z
    .string()
    .trim()
    .min(2, "Please select your industry / business type.")
    .max(100),
  email: z
    .string()
    .trim()
    .email("Please enter a valid email address.")
    .max(254),
  phone: z
    .string()
    .trim()
    .regex(
      /^[+]?[0-9\s-]{10,16}$/,
      "Please enter a valid 10-15 digit phone number.",
    ),
  whatsapp: z.string().trim().max(24).optional().or(z.literal("")),
  city: z.string().trim().max(100).optional().or(z.literal("")),
  quantityReq: z.string().trim().max(120).optional().or(z.literal("")),
  message: z.string().trim().max(2000).optional().or(z.literal("")),
  sourcePage: z.string().trim().max(120).optional(),
  products: z.array(enquiryProductItemSchema).max(50).optional(),
  website: z.string().max(200).optional(),
});

export type EnquiryFormInput = z.infer<typeof enquiryFormSchema>;
