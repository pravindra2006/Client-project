import { z } from "zod";

export const leadPipelineStatusSchema = z.enum([
  "new",
  "contacted",
  "quoted",
  "won",
  "lost",
]);

export const sampleStatusSchema = z.enum([
  "not_requested",
  "requested",
  "received",
  "approved",
  "rejected",
]);

export const analyticsEventNameSchema = z.enum([
  "consultancy_page_view",
  "service_selected",
  "service_removed",
  "match_preview_opened",
  "city_filter_changed",
  "consultancy_lead_started",
  "consultancy_lead_submitted",
  "package_recommended",
  "checkout_started",
  "payment_success",
  "business_navigator_started",
  "business_navigator_completed",
]);

export const sectionToneSchema = z.enum([
  "ivory",
  "surface",
  "indigo",
  "champagne",
]);

export const sectionTypeSchema = z.enum([
  "hero",
  "vendor_categories",
  "services_catalog",
  "consultancy_form",
  "directory_ledger",
  "plans",
  "checklist",
  "faq",
  "rich_text",
  "cta_banner",
]);

export const studioBlockSchema = z.object({
  id: z.string().trim().min(1).max(120),
  type: sectionTypeSchema,
  eyebrow: z.string().max(240).optional(),
  title: z.string().trim().min(1).max(300),
  subtitle: z.string().max(1500).optional(),
  body: z.string().max(6000).optional(),
  primaryCtaLabel: z.string().max(120).optional(),
  primaryCtaHref: z.string().max(300).optional(),
  secondaryCtaLabel: z.string().max(120).optional(),
  secondaryCtaHref: z.string().max(300).optional(),
  badgeText: z.string().max(80).optional(),
  tone: sectionToneSchema.optional(),
  isVisible: z.boolean(),
  sortOrder: z.number().int().min(0),
  items: z
    .array(
      z.object({
        id: z.string().trim().min(1),
        title: z.string().trim().min(1).max(300),
        description: z.string().max(1500).optional(),
        badge: z.string().max(80).optional(),
        isVisible: z.boolean(),
      }),
    )
    .optional(),
  faqs: z
    .array(
      z.object({
        id: z.string().trim().min(1),
        question: z.string().trim().min(1).max(400),
        answer: z.string().trim().min(1).max(3000),
        isVisible: z.boolean(),
      }),
    )
    .optional(),
  ledgerColumns: z
    .object({
      showCity: z.boolean().optional(),
      showCategory: z.boolean().optional(),
      showSpecialty: z.boolean().optional(),
      showContact: z.boolean().optional(),
      showVerifiedBadge: z.boolean().optional(),
      showCityFilter: z.boolean().optional(),
      showCategoryFilter: z.boolean().optional(),
    })
    .optional(),
  categoryDisplay: z
    .object({
      showVendorCounts: z.boolean().optional(),
      showHighlights: z.boolean().optional(),
      showSelectAction: z.boolean().optional(),
      columns: z.union([z.literal(2), z.literal(3), z.literal(4)]).optional(),
    })
    .optional(),
});

export const studioLeadCreateSchema = z.object({
  name: z.string().trim().min(2, "Please enter your full name.").max(120),
  companyName: z.string().trim().max(160).optional().default(""),
  phone: z
    .string()
    .trim()
    .regex(
      /^[+\d][\d\s-]{6,22}$/,
      "Please enter a valid phone / WhatsApp number.",
    ),
  email: z
    .string()
    .trim()
    .email("Please enter a valid email address.")
    .max(254)
    .optional()
    .or(z.literal("")),
  city: z.string().trim().max(120).optional().default(""),
  businessStage: z.string().trim().max(160).optional().default(""),
  budgetRange: z.string().trim().max(120).optional().default(""),
  sourceTrack: z
    .enum(["quote", "navigator", "package_match"])
    .optional()
    .default("quote"),
  selectedCategoryIds: z.array(z.string().trim().min(1)).max(40).default([]),
  selectedCategoryNames: z.array(z.string().trim().min(1)).max(40).default([]),
  answers: z
    .array(
      z.object({
        fieldKey: z.string().trim().min(1).max(120),
        fieldLabel: z.string().trim().min(1).max(240),
        fieldType: z.string().trim().min(1).max(40),
        valueJson: z.unknown(),
      }),
    )
    .max(60)
    .default([]),
  website: z.string().max(200).optional(),
});

export const studioCategoryUpsertSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(2).max(160),
  shortTag: z.string().trim().max(120).optional().nullable(),
  description: z.string().trim().max(1500).optional().default(""),
  icon: z.string().trim().max(40).optional().default("briefcase"),
  badge: z.string().trim().max(60).optional().nullable(),
  priceLabel: z.string().trim().max(120).optional().nullable(),
  turnaround: z.string().trim().max(120).optional().nullable(),
  highlightsJson: z.array(z.string().trim().max(240)).optional().default([]),
  addToFormChecklist: z.boolean().optional().default(true),
  sortOrder: z.number().int().min(0).optional().default(0),
  isVisible: z.boolean().optional().default(true),
  isActive: z.boolean().optional().default(true),
});

export const studioDraftSaveSchema = z.object({
  expectedDraftVersion: z.number().int().min(1).optional(),
  blocksJson: z.array(studioBlockSchema).optional(),
  formJson: z.record(z.string(), z.unknown()).optional(),
  metaJson: z.record(z.string(), z.unknown()).optional(),
  changelog: z.string().trim().max(400).optional(),
});

export const studioLeadStagePatchSchema = z.object({
  status: leadPipelineStatusSchema,
  note: z.string().trim().max(1000).optional(),
});

export const studioLeadNoteSchema = z.object({
  internalNotes: z.string().trim().max(4000),
});

export const studioQuotationCreateSchema = z.object({
  title: z.string().trim().min(2).max(240),
  notes: z.string().trim().max(2000).optional(),
  validDays: z.number().int().min(1).max(180).optional().default(15),
  items: z
    .array(
      z.object({
        description: z.string().trim().min(2).max(300),
        quantityLabel: z.string().trim().max(120).optional(),
        amountPaise: z.number().int().nonnegative(),
      }),
    )
    .min(1)
    .max(30),
});

export const shortlistUpsertSchema = z.object({
  vendorId: z.string().uuid(),
  sampleStatus: sampleStatusSchema.optional(),
  quotedRate: z.string().trim().max(200).nullable().optional(),
  privateNotes: z.string().trim().max(4000).nullable().optional(),
  isPinned: z.boolean().optional(),
});

export const businessAssessmentUpsertSchema = z.object({
  sessionToken: z.string().trim().max(120).optional(),
  businessType: z.string().trim().max(160).optional(),
  businessStage: z.string().trim().max(160).optional(),
  investmentBudget: z.string().trim().max(160).optional(),
  operationalJson: z.record(z.string(), z.unknown()).optional(),
  selectedCategoryIdsJson: z.array(z.string().trim()).optional(),
  answersJson: z.record(z.string(), z.unknown()).optional(),
  currentStep: z.number().int().min(1).max(5).optional(),
  complete: z.boolean().optional(),
});

export const analyticsTrackSchema = z.object({
  eventName: analyticsEventNameSchema,
  sessionHash: z.string().trim().max(120).optional(),
  categorySlug: z.string().trim().max(120).optional(),
  city: z.string().trim().max(120).optional(),
  metadataJson: z.record(z.string(), z.unknown()).optional(),
});
