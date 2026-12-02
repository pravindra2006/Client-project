import { z } from "zod";
import { enquiryStatusSchema } from "./common";

export const enquiryProductItemSchema = z.object({
  productId: z.string().trim().max(80).optional(),
  name: z.string().trim().min(1).max(160),
  sku: z.string().trim().max(80).optional(),
  moq: z.string().trim().max(80).optional(),
  packaging: z.string().trim().max(80).optional(),
  quantity: z.string().trim().max(80).optional(),
});

export type EnquiryProductItem = z.infer<typeof enquiryProductItemSchema>;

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

export const enquiryPatchSchema = z.object({
  id: z.string().uuid(),
  status: enquiryStatusSchema.optional(),
  internalNotes: z.string().max(3000).nullable().optional(),
});
