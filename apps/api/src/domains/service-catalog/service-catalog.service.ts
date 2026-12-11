import {
  toSlug,
  type CategoryMigrationReport,
  type ServiceCategoryDto,
} from "@devashish/shared";
import type { DbClient } from "../../db/prisma";
import { DEFAULT_CONSULTANCY_CONFIG } from "../../lib/catalog";

function normalizeCatKey(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

const LEGACY_ALIAS_MAP: Record<string, string> = {
  "perfumery house": "Perfume & Attar Suppliers",
  "perfume and attar": "Perfume & Attar Suppliers",
  "perfume and attar suppliers": "Perfume & Attar Suppliers",
  "packaging wala": "Packaging, Pouches & Box Printers",
  "bottles boxes and packaging": "Packaging, Pouches & Box Printers",
  "packaging pouches and box printers": "Packaging, Pouches & Box Printers",
  coating: "Coating & Dipping Services",
  "coating and dipping services": "Coating & Dipping Services",
  "bamboo sticks": "Bamboo Sticks & Charcoal",
  "bamboo sticks and charcoal": "Bamboo Sticks & Charcoal",
  "social media handler": "Social Media, Reels & Brand Agencies",
  "brand marketing and media": "Social Media, Reels & Brand Agencies",
  "social media reels and brand agencies":
    "Social Media, Reels & Brand Agencies",
  "website developer": "Website Developer & E-Commerce",
  "website developer and e commerce": "Website Developer & E-Commerce",
  "premix and raw materials": "Premix, Jiggit & Wood Powder",
  "premix jiggit and wood powder": "Premix, Jiggit & Wood Powder",
  "agarbatti and soap machinery": "Agarbatti & Dhoop Machinery",
  "agarbatti and dhoop machinery": "Agarbatti & Dhoop Machinery",
  "gst barcode and export setup": "GST, Barcode & Export Setup",
};

/**
 * Ensures initial ServiceCategory rows exist from DEFAULT_CONSULTANCY_CONFIG
 * without overwriting any existing customized categories.
 */
export async function ensureSeededServiceCategories(
  prisma: DbClient,
): Promise<void> {
  const existingCount = await prisma.serviceCategory.count();
  if (existingCount > 0) return;

  // Only seed a brand-new install. If an admin has ever managed categories,
  // an empty table is intentional — don't resurrect deleted defaults.
  const adminTouched = await prisma.activityLog.count({
    where: { entityType: "service_categories" },
  });
  if (adminTouched > 0) return;

  const defaults = DEFAULT_CONSULTANCY_CONFIG.vendorCategories ?? [];
  for (const vc of defaults) {
    const slug = toSlug(vc.shortTag || vc.name);
    await prisma.serviceCategory.upsert({
      where: { slug },
      update: {},
      create: {
        slug,
        name: vc.name,
        shortTag: vc.shortTag ?? null,
        description: vc.description,
        icon: vc.icon,
        badge: vc.badge ?? null,
        priceLabel: vc.priceLabel ?? null,
        turnaround: vc.turnaround ?? null,
        highlightsJson: (vc.highlights ?? []) as unknown as never,
        addToFormChecklist: vc.addToFormChecklist !== false,
        sortOrder: vc.sortOrder,
        isVisible: vc.isVisible !== false,
        isActive: true,
      },
    });
  }
}

/**
 * Idempotently migrates legacy free-text `SupplierResource.category` values
 * to normalized `ServiceCategory` + `VendorCategoryRelation` rows while
 * preserving the original `SupplierResource.category` string.
 */
export async function migrateLegacySupplierCategories(
  prisma: DbClient,
): Promise<CategoryMigrationReport> {
  await ensureSeededServiceCategories(prisma);

  const report: CategoryMigrationReport = {
    totalProcessed: 0,
    mappedCount: 0,
    unmatchedCount: 0,
    duplicateCount: 0,
    failedCount: 0,
    createdCategories: [],
    unmatchedVendors: [],
    duplicateMappings: [],
    errors: [],
  };

  const [categories, vendors, existingRels] = await Promise.all([
    prisma.serviceCategory.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.supplierResource.findMany(),
    prisma.vendorCategoryRelation.findMany(),
  ]);

  const byNorm = new Map<string, (typeof categories)[number]>();
  for (const cat of categories) {
    const keys = [
      normalizeCatKey(cat.name),
      ...(cat.shortTag ? [normalizeCatKey(cat.shortTag)] : []),
      normalizeCatKey(cat.slug),
    ];
    for (const k of keys) {
      if (!k) continue;
      if (byNorm.has(k) && byNorm.get(k)!.id !== cat.id) {
        report.duplicateCount += 1;
        report.duplicateMappings.push({
          categoryName: cat.name,
          mergedIntoId: byNorm.get(k)!.id,
        });
      } else {
        byNorm.set(k, cat);
      }
    }
  }

  const relSet = new Set(
    existingRels.map((r) => `${r.vendorId}:${r.categoryId}`),
  );

  for (const vendor of vendors) {
    report.totalProcessed += 1;
    try {
      const raw = (vendor.category ?? "").trim();
      const norm = normalizeCatKey(raw);
      const aliasedName = LEGACY_ALIAS_MAP[norm];
      let matched =
        byNorm.get(norm) ??
        (aliasedName ? byNorm.get(normalizeCatKey(aliasedName)) : undefined);

      if (!matched && norm) {
        // Auto-create an unmapped legacy category instead of ever discarding a vendor
        const slug = toSlug(raw) || `legacy-${vendor.id.slice(0, 6)}`;
        matched = await prisma.serviceCategory.upsert({
          where: { slug },
          update: {},
          create: {
            slug,
            name: raw,
            shortTag: raw,
            description: "Migrated from legacy vendor category",
            icon: "briefcase",
            sortOrder: categories.length + report.createdCategories.length + 1,
            isVisible: true,
            isActive: true,
          },
        });
        byNorm.set(norm, matched);
        report.createdCategories.push(raw);
      }

      if (!matched) {
        report.unmatchedCount += 1;
        report.unmatchedVendors.push({
          vendorId: vendor.id,
          supplierName: vendor.supplierName,
          legacyCategory: raw,
        });
        continue;
      }

      const relKey = `${vendor.id}:${matched.id}`;
      if (!relSet.has(relKey)) {
        await prisma.vendorCategoryRelation.create({
          data: {
            vendorId: vendor.id,
            categoryId: matched.id,
            isPrimary: true,
          },
        });
        relSet.add(relKey);
      }
      report.mappedCount += 1;
    } catch (err) {
      report.failedCount += 1;
      report.errors.push(
        `${vendor.supplierName}: ${err instanceof Error ? err.message : "Unknown error"}`,
      );
    }
  }

  return report;
}

export async function listCategoriesWithVendorCounts(
  prisma: DbClient,
  options: { includeHidden?: boolean } = {},
): Promise<ServiceCategoryDto[]> {
  await ensureSeededServiceCategories(prisma);

  const [categories, vendors, relations] = await Promise.all([
    prisma.serviceCategory.findMany({
      where: options.includeHidden
        ? { isActive: true }
        : { isActive: true, isVisible: true },
      orderBy: { sortOrder: "asc" },
    }),
    prisma.supplierResource.findMany({
      where: {
        isActive: true,
        isVerified: true,
        verificationStatus: "verified",
        displayApproved: true,
      },
      select: { id: true, category: true },
    }),
    prisma.vendorCategoryRelation.findMany({
      select: { vendorId: true, categoryId: true },
    }),
  ]);

  const activeVendorIds = new Set(vendors.map((v) => v.id));
  const countByCatId = new Map<string, Set<string>>();

  for (const rel of relations) {
    if (!activeVendorIds.has(rel.vendorId)) continue;
    const set = countByCatId.get(rel.categoryId) ?? new Set<string>();
    set.add(rel.vendorId);
    countByCatId.set(rel.categoryId, set);
  }

  // Fallback count by normalized legacy category name for vendors without explicit relation rows
  for (const v of vendors) {
    const vNorm = normalizeCatKey(v.category);
    for (const cat of categories) {
      if (
        normalizeCatKey(cat.name) === vNorm ||
        (cat.shortTag && normalizeCatKey(cat.shortTag) === vNorm)
      ) {
        const set = countByCatId.get(cat.id) ?? new Set<string>();
        set.add(v.id);
        countByCatId.set(cat.id, set);
      }
    }
  }

  return categories.map((cat) => ({
    id: cat.id,
    slug: cat.slug,
    name: cat.name,
    shortTag: cat.shortTag ?? undefined,
    description: cat.description ?? "",
    icon: cat.icon as ServiceCategoryDto["icon"],
    badge: cat.badge ?? undefined,
    priceLabel: cat.priceLabel ?? undefined,
    turnaround: cat.turnaround ?? undefined,
    highlights: Array.isArray(cat.highlightsJson)
      ? (cat.highlightsJson as string[])
      : [],
    addToFormChecklist: cat.addToFormChecklist,
    isVisible: cat.isVisible,
    isActive: cat.isActive,
    sortOrder: cat.sortOrder,
    verifiedVendorCount: countByCatId.get(cat.id)?.size ?? 0,
  }));
}
