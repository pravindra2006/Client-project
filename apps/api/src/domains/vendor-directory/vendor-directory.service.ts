import {
  parseCsvRecords,
  type MatchPreviewResponse,
  type MatchPreviewVendorDto,
  type PackageDto,
  type RecommendedPackageDto,
  type VendorCsvImportReport,
} from "@devashish/shared";
import type { DbClient } from "../../db/prisma";
import { listCategoriesWithVendorCounts } from "../service-catalog/service-catalog.service";

function norm(s: string | null | undefined): string {
  return (s ?? "").trim().toLowerCase();
}

export async function recommendBestPackageServerSide(
  prisma: DbClient,
  selectedCategoriesCount: number,
  eligibleVendorCount: number,
): Promise<RecommendedPackageDto | null> {
  const packages = await prisma.package.findMany({
    where: { isActive: true },
    include: { packageModules: { select: { moduleId: true } } },
    orderBy: { sortOrder: "asc" },
  });
  if (packages.length === 0) return null;

  const toDto = (p: (typeof packages)[number]): PackageDto => ({
    id: p.id,
    name: p.name,
    slug: p.slug,
    tagline: p.tagline,
    priceInr: Number(p.priceInr),
    validityDays: p.validityDays,
    featuresJson: Array.isArray(p.featuresJson)
      ? (p.featuresJson as string[])
      : [],
    consultationCredits: p.consultationCredits,
    liveClassQuota: p.liveClassQuota,
    sortOrder: p.sortOrder,
    isFeatured: p.isFeatured,
    isActive: p.isActive,
    moduleIds: p.packageModules.map((pm) => pm.moduleId),
  });

  // Deterministic server-side rule grounded in configured packages:
  // 1 category -> starter/lowest tier; 2-4 categories -> featured/mid tier; 5+ -> highest module tier.
  let chosen = packages.find((p) => p.isFeatured) ?? packages[0]!;
  let reason = "Includes full vendor contacts, study modules & advisory calls";

  if (selectedCategoriesCount <= 1 && packages[0]) {
    chosen = packages[0];
    reason = "Focused starter access for your selected category";
  } else if (selectedCategoriesCount >= 5 && packages.length > 2) {
    chosen = packages[packages.length - 1]!;
    reason =
      "Comprehensive multi-category sourcing, compliance & founder advisory credits";
  } else if (packages.find((p) => p.isFeatured)) {
    chosen = packages.find((p) => p.isFeatured)!;
    reason =
      "Best-fit all-India directory access across your selected service categories";
  }

  return {
    package: toDto(chosen),
    eligibleVendorCount,
    unlockedModuleCount: chosen.packageModules.length,
    reason,
  };
}

export async function getMaskedMatchPreview(
  prisma: DbClient,
  params: {
    categoryIds?: string[];
    categoryNames?: string[];
    city?: string;
    limit?: number;
  },
): Promise<MatchPreviewResponse> {
  const [categories, relations, verifiedVendors] = await Promise.all([
    listCategoriesWithVendorCounts(prisma),
    prisma.vendorCategoryRelation.findMany(),
    // Strictly select ONLY non-PII public fields!
    prisma.supplierResource.findMany({
      where: {
        isActive: true,
        isVerified: true,
        verificationStatus: "verified",
        displayApproved: true,
      },
      select: {
        id: true,
        supplierName: true,
        category: true,
        city: true,
        state: true,
        supplySpecialty: true,
        moqNotes: true,
        capacityNotes: true,
        isVerified: true,
      },
      orderBy: [{ city: "asc" }, { supplierName: "asc" }],
    }),
  ]);

  const catIds = new Set((params.categoryIds ?? []).filter(Boolean));
  const catNamesNorm = new Set(
    (params.categoryNames ?? []).map(norm).filter(Boolean),
  );

  // Resolve names for passed categoryIds too
  for (const cat of categories) {
    if (catIds.has(cat.id)) {
      catNamesNorm.add(norm(cat.name));
      if (cat.shortTag) catNamesNorm.add(norm(cat.shortTag));
    }
  }

  const vendorIdsFromRelations = new Set(
    relations.filter((r) => catIds.has(r.categoryId)).map((r) => r.vendorId),
  );

  const hasSelection = catIds.size > 0 || catNamesNorm.size > 0;
  const matchedByService = hasSelection
    ? verifiedVendors.filter(
        (v) =>
          vendorIdsFromRelations.has(v.id) ||
          catNamesNorm.has(norm(v.category)),
      )
    : verifiedVendors;

  const cities = Array.from(
    new Set(
      matchedByService
        .map((v) => v.city)
        .filter((c): c is string => Boolean(c)),
    ),
  ).sort();

  const cityFilter = norm(params.city);
  const filtered = cityFilter
    ? matchedByService.filter((v) => norm(v.city) === cityFilter)
    : matchedByService;

  const limit = Math.max(1, Math.min(24, params.limit ?? 12));
  const maskedVendors: MatchPreviewVendorDto[] = filtered
    .slice(0, limit)
    .map((v) => {
      const catMeta = categories.find((c) => norm(c.name) === norm(v.category));
      return {
        id: v.id,
        displayName: v.supplierName,
        city: v.city ?? "India",
        state: v.state ?? "",
        category: v.category,
        categoryId: catMeta?.id ?? null,
        specialty: v.supplySpecialty ?? v.category,
        moqNotes: v.moqNotes ?? null,
        capacityNotes: v.capacityNotes ?? null,
        isVerified: v.isVerified,
        contactLocked: true,
      };
    });

  const recommendedPackage = await recommendBestPackageServerSide(
    prisma,
    Math.max(catIds.size, catNamesNorm.size),
    matchedByService.length,
  );

  const alternativeCategories = categories
    .filter((c) => !catIds.has(c.id) && c.verifiedVendorCount > 0)
    .slice(0, 4)
    .map((c) => ({
      id: c.id,
      name: c.name,
      shortTag: c.shortTag,
      verifiedVendorCount: c.verifiedVendorCount,
    }));

  return {
    totalMatched: filtered.length,
    cities,
    vendors: maskedVendors,
    recommendedPackage,
    alternativeCategories,
  };
}

export async function bulkImportVendorsCsv(
  prisma: DbClient,
  csvText: string,
  actorId: string,
): Promise<VendorCsvImportReport> {
  const rows = parseCsvRecords(csvText);
  const report: VendorCsvImportReport = {
    totalRows: rows.length,
    importedCount: 0,
    skippedDuplicates: 0,
    invalidRows: [],
  };

  if (rows.length === 0) return report;

  const [existingVendors, categories] = await Promise.all([
    prisma.supplierResource.findMany({
      select: { id: true, supplierName: true, city: true, phone: true },
    }),
    prisma.serviceCategory.findMany(),
  ]);

  const seenNameCity = new Set(
    existingVendors.map((v) => `${norm(v.supplierName)}::${norm(v.city)}`),
  );
  const seenPhones = new Set(
    existingVendors.map((v) => norm(v.phone)).filter(Boolean),
  );

  for (let i = 0; i < rows.length; i += 1) {
    const r = rows[i] ?? {};
    const rowNumber = i + 2; // 1-based + header row
    const supplierName = (
      r.supplierName ||
      r.supplier_name ||
      r.vendorName ||
      r.name ||
      ""
    ).trim();
    const category = (r.category || r.service || "").trim();
    const city = (r.city || "").trim();
    const state = (r.state || "").trim();
    const phone = (r.phone || r.mobile || "").trim();

    if (supplierName.length < 2) {
      report.invalidRows.push({
        rowNumber,
        supplierName: supplierName || "(blank)",
        reason: "Missing supplier name (minimum 2 characters).",
      });
      continue;
    }
    if (category.length < 2) {
      report.invalidRows.push({
        rowNumber,
        supplierName,
        reason: "Missing category.",
      });
      continue;
    }
    if (phone.length < 7) {
      report.invalidRows.push({
        rowNumber,
        supplierName,
        reason: "Missing or invalid phone number.",
      });
      continue;
    }
    if (city.length < 2) {
      report.invalidRows.push({
        rowNumber,
        supplierName,
        reason: "Missing city.",
      });
      continue;
    }

    const nameCityKey = `${norm(supplierName)}::${norm(city)}`;
    if (seenNameCity.has(nameCityKey) || seenPhones.has(norm(phone))) {
      report.skippedDuplicates += 1;
      continue;
    }

    const created = await prisma.supplierResource.create({
      data: {
        supplierName,
        category,
        city,
        state: state || null,
        contactPerson:
          (r.contactPerson || r.contact_person || "").trim() || null,
        phone,
        whatsappNumber: (r.whatsappNumber || r.whatsapp || "").trim() || phone,
        email: (r.email || "").trim() || null,
        instagramHandle:
          (r.instagramHandle || r.instagram || "").trim() || null,
        youtubeHandle: (r.youtubeHandle || r.youtube || "").trim() || null,
        websiteUrl: (r.websiteUrl || r.website || "").trim() || null,
        supplySpecialty:
          (r.supplySpecialty || r.specialty || "").trim() || null,
        moqNotes: (r.moqNotes || r.moq || "").trim() || null,
        capacityNotes: (r.capacityNotes || "").trim() || null,
        verificationStatus: "verified",
        displayApproved: true,
        verifiedAt: new Date(),
        verifiedBy: actorId,
        isVerified: true,
        isActive: true,
      },
    });

    seenNameCity.add(nameCityKey);
    seenPhones.add(norm(phone));

    const matchedCat = categories.find(
      (c) =>
        norm(c.name) === norm(category) || norm(c.shortTag) === norm(category),
    );
    if (matchedCat) {
      await prisma.vendorCategoryRelation.create({
        data: {
          vendorId: created.id,
          categoryId: matchedCat.id,
          isPrimary: true,
        },
      });
    }

    report.importedCount += 1;
  }

  return report;
}
