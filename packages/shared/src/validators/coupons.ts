import { z } from "zod";

export const couponCodeSchema = z
  .string()
  .trim()
  .min(4, "Coupon code must be at least 4 characters.")
  .max(32)
  .regex(/^[A-Za-z0-9_-]+$/, "Use only letters, numbers, - or _.")
  .transform((v) => v.toUpperCase());

export const couponCreateSchema = z
  .object({
    code: couponCodeSchema.optional(),
    description: z.string().trim().max(240).optional(),
    discountType: z.enum(["percent", "flat"]),
    discountValue: z.number().positive(),
    assignedUserId: z.string().uuid().nullable().optional(),
    packageId: z.string().uuid().nullable().optional(),
    maxRedemptions: z.number().int().min(1).max(10000).default(1),
    validForDays: z.number().int().min(1).max(365).nullable().optional(),
    sendEmail: z.boolean().default(false),
  })
  .refine((v) => v.discountType !== "percent" || v.discountValue <= 100, {
    message: "Percent discount cannot exceed 100.",
    path: ["discountValue"],
  });

export const couponPatchSchema = z.object({
  couponId: z.string().uuid(),
  isActive: z.boolean(),
});

export const couponQuoteSchema = z.object({
  packageId: z.string().uuid(),
  couponCode: couponCodeSchema,
});
