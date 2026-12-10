import { z } from "zod";
import {
  bookingStatusSchema,
  liveClassStatusSchema,
  resourceTypeSchema,
} from "./common";

export const bookingCreateSchema = z.object({
  enrollmentId: z.string().uuid(),
  slotAt: z.string().datetime(),
  topic: z.string().trim().min(5).max(240),
  notes: z.string().trim().max(1000).optional(),
});

export const progressUpdateSchema = z.object({
  lessonId: z.string().uuid(),
  isCompleted: z.boolean(),
});

export const createOrderSchema = z.object({
  packageId: z.string().uuid(),
  couponCode: z
    .string()
    .trim()
    .max(32)
    .transform((v) => v.toUpperCase())
    .optional(),
});

export const verifyPaymentSchema = z.object({
  razorpay_order_id: z.string().min(5),
  razorpay_payment_id: z.string().min(5),
  razorpay_signature: z.string().min(10),
});

export const consultancyRequestAnswerSchema = z.object({
  fieldId: z.string().trim().min(1).max(120),
  key: z.string().trim().min(1).max(120),
  label: z.string().trim().min(1).max(240),
  type: z.string().trim().min(1).max(40),
  value: z.union([
    z.string().max(4000),
    z.array(z.string().max(240)),
    z.boolean(),
  ]),
});

export const consultancyRequestSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name.").max(120),
  companyName: z.string().trim().max(160).optional().default(""),
  phone: z
    .string()
    .trim()
    .min(7, "Please enter a valid phone or WhatsApp number.")
    .max(30),
  email: z
    .string()
    .trim()
    .email("Please enter a valid email address.")
    .max(254)
    .optional()
    .or(z.literal("")),
  city: z.string().trim().max(120).optional().default(""),
  businessType: z
    .string()
    .trim()
    .max(160)
    .optional()
    .default("Consultancy Request"),
  notes: z.string().trim().max(4000).optional().default(""),
  answers: z.array(consultancyRequestAnswerSchema).max(60).default([]),
  website: z.string().max(200).optional(),
});

export const consultancyMutationSchema = z
  .discriminatedUnion("entity", [
    z.object({
      entity: z.literal("consultancy_config"),
      config: z.record(z.string(), z.unknown()),
    }),
    z.object({
      entity: z.literal("package"),
      id: z.string().uuid().optional(),
      name: z.string().trim().min(2),
      slug: z.string().trim().min(2),
      tagline: z.string().trim().nullable().optional(),
      bundleLabel: z.string().trim().max(120).nullable().optional(),
      priceInr: z.number().nonnegative(),
      validityDays: z.number().int().positive().nullable().optional(),
      featuresJson: z.array(z.string()).optional().default([]),
      consultationCredits: z.number().int().min(0).optional().default(0),
      liveClassQuota: z.number().int().min(0).optional().default(0),
      sortOrder: z.number().int().min(0).optional().default(0),
      moduleIds: z.array(z.string().uuid()).optional().default([]),
      unlockAllCategories: z.boolean().optional().default(true),
      includedCategoryIds: z.array(z.string().uuid()).optional().default([]),
      includeMarketingSocial: z.boolean().optional().default(true),
      allowCsvExport: z.boolean().optional().default(true),
      isFeatured: z.boolean().optional().default(false),
      isActive: z.boolean().optional().default(true),
    }),
    z.object({
      entity: z.literal("module"),
      id: z.string().uuid().optional(),
      moduleNumber: z.number().int().min(1).max(100),
      title: z.string().trim().min(2),
      summary: z.string().nullable().optional(),
      sortOrder: z.number().int().min(0).optional().default(0),
      isPublished: z.boolean().optional().default(true),
    }),
    z.object({
      entity: z.literal("lesson"),
      id: z.string().uuid().optional(),
      moduleId: z.string().uuid(),
      title: z.string().trim().min(2),
      durationMinutes: z.number().int().min(0).nullable().optional(),
      videoPath: z.string().nullable().optional(),
      contentMd: z.string().nullable().optional(),
      sortOrder: z.number().int().min(0).optional().default(0),
      isPublished: z.boolean().optional().default(true),
    }),
    z.object({
      entity: z.literal("lesson_resource"),
      lessonId: z.string().uuid(),
      moduleId: z.string().uuid(),
      title: z.string().trim().min(2),
      resourceType: resourceTypeSchema,
      storagePath: z.string().nullable().optional(),
      externalUrl: z.string().nullable().optional(),
    }),
    z.object({
      entity: z.literal("supplier"),
      id: z.string().uuid().optional(),
      supplierName: z
        .string()
        .trim()
        .min(2, "Please enter vendor / agency name."),
      category: z.string().trim().min(2, "Please select a supply category."),
      city: z.string().trim().nullable().optional(),
      state: z.string().trim().nullable().optional(),
      contactPerson: z.string().trim().nullable().optional(),
      phone: z.string().trim().nullable().optional(),
      whatsappNumber: z.string().trim().nullable().optional(),
      email: z
        .string()
        .trim()
        .email("Please enter a valid email address.")
        .nullable()
        .optional()
        .or(z.literal("")),
      instagramHandle: z.string().trim().nullable().optional(),
      youtubeHandle: z.string().trim().nullable().optional(),
      websiteUrl: z
        .string()
        .trim()
        .url("Please enter a valid website link (starting with https://).")
        .nullable()
        .optional()
        .or(z.literal("")),
      supplySpecialty: z.string().trim().nullable().optional(),
      moqNotes: z.string().trim().nullable().optional(),
      rating: z.number().min(1).max(5).nullable().optional(),
      isVerified: z.boolean().optional().default(true),
      isActive: z.boolean().optional().default(true),
    }),
    z.object({
      entity: z.literal("live_class"),
      id: z.string().uuid().optional(),
      packageId: z.string().uuid(),
      title: z.string().trim().min(2),
      description: z.string().nullable().optional(),
      scheduledAt: z.string().datetime(),
      meetingUrl: z.string().url(),
      status: liveClassStatusSchema.optional().default("scheduled"),
    }),
    z.object({
      entity: z.literal("booking_status"),
      id: z.string().uuid(),
      status: bookingStatusSchema,
      meetingUrl: z
        .string()
        .trim()
        .url()
        .nullable()
        .optional()
        .or(z.literal("")),
      notes: z.string().nullable().optional(),
    }),
  ])
  .superRefine((val, ctx) => {
    if (val.entity === "supplier" && !val.id) {
      if (!val.phone || val.phone.length < 7) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["phone"],
          message: "Please enter a valid vendor phone number.",
        });
      }
      if (!val.city || val.city.length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["city"],
          message: "Please enter the vendor's city.",
        });
      }
      if (!val.state || val.state.length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["state"],
          message: "Please select or enter the vendor's state.",
        });
      }
    }
  });
