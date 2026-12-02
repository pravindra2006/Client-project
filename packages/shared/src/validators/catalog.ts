import { z } from "zod";
import { productStatusSchema } from "./common";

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

export const productMutationSchema = z.discriminatedUnion("entity", [
  z.object({
    entity: z.literal("category"),
    name: z.string().trim().min(2).max(120),
    slug: z.string().trim().min(2).max(120),
    description: z.string().trim().max(500).nullable().optional(),
    imageUrl: z.string().trim().max(500).nullable().optional(),
    sortOrder: z.number().int().min(0).optional().default(0),
    isActive: z.boolean().optional().default(true),
  }),
  z.object({
    entity: z.literal("product"),
    categoryId: z.string().uuid(),
    name: z.string().trim().min(2).max(180),
    slug: z.string().trim().min(2).max(180),
    sku: z.string().trim().min(2).max(80),
    fragranceFamily: z.string().trim().max(100).optional().default(""),
    industries: z.array(z.string().trim()).optional().default([]),
    shortDescription: z.string().trim().max(500).nullable().optional(),
    description: z.string().trim().max(5000).nullable().optional(),
    moq: z.string().trim().max(100).optional().default(""),
    packagingSizes: z.array(z.string().trim()).optional().default([]),
    specificationsJson: z.record(z.string(), z.unknown()).optional(),
    imagesJson: z
      .array(z.object({ url: z.string(), alt: z.string() }))
      .optional(),
    priceInr: z.number().nonnegative().nullable().optional(),
    showPrice: z.boolean().optional().default(false),
    isFeatured: z.boolean().optional().default(false),
    status: productStatusSchema.optional().default("draft"),
  }),
  z.object({
    entity: z.literal("bulk_import"),
    csvText: z.string().min(5),
  }),
]);
