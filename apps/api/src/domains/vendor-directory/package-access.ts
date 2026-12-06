import type { PackageDto } from "@devashish/shared";
import type { DbClient } from "../../db/prisma";

interface MinimalServiceCategory {
  id: string;
  slug: string;
  name: string;
  shortTag?: string | null;
  isActive?: boolean;
  isVisible?: boolean;
}

interface MinimalPackageRow {
  id: string;
  name: string;
  slug: string;
  tagline: string | null;
  priceInr: number | unknown;
  validityDays: number | null;
  featuresJson: unknown;
  consultationCredits: number;
  liveClassQuota: number;
  sortOrder: number;
  isFeatured: boolean;
  isActive: boolean;
  bundleLabel?: string | null;
  unlockAllCategories?: boolean | number | null;
  includedCategoryIdsJson?: unknown;
  includeMarketingSocial?: boolean | number | null;
  allowCsvExport?: boolean | number | null;
  packageModules?: Array<{ moduleId: string }>;
  moduleIds?: string[];
}

export interface ResolvedPackageAccess {
  bundleLabel: string | null;
  unlockAllCategories: boolean;
  includedCategoryIds: string[];
  includedCategoryNames: string[];
  includeMarketingSocial: boolean;
  allowCsvExport: boolean;
}

function norm(s: string | null | undefined): string {
  return (s ?? "").trim().toLowerCase();
}

function asBool(
  v: boolean | number | null | undefined,
  fallback: boolean,
): boolean {
  if (typeof v === "boolean") return v;
  if (typeof v === "number") return v !== 0;
  return fallback;
}

const AGARBATTI_CORE_PATTERNS = [
  "perfumery",
  "perfume",
  "attar",
  "bamboo",
  "premix",
  "jiggit",
  "coating",
  "packaging",
  "machinery",
];

const GROWTH_MARKETING_PATTERNS = [
  "social media",
  "website developer",
  "e-commerce",
];

function isAgarbattiZeroToEndCategory(cat: MinimalServiceCategory): boolean {
  const hay = `${norm(cat.slug)} ${norm(cat.name)} ${norm(cat.shortTag)}`;
  return AGARBATTI_CORE_PATTERNS.some((p) => hay.includes(p));
}

function isProGrowthCategory(cat: MinimalServiceCategory): boolean {
  if (isAgarbattiZeroToEndCategory(cat)) return true;
  const hay = `${norm(cat.slug)} ${norm(cat.name)} ${norm(cat.shortTag)}`;
  return GROWTH_MARKETING_PATTERNS.some((p) => hay.includes(p));
}

export function resolvePackageAccessScope(
  pkg: MinimalPackageRow,
  categories: MinimalServiceCategory[],
): ResolvedPackageAccess {
  const activeCats = categories.filter((c) => c.isActive !== false);
  const unlockAll = asBool(pkg.unlockAllCategories, true);
  const includeMarketingSocial = asBool(pkg.includeMarketingSocial, true);
  const allowCsvExport = asBool(pkg.allowCsvExport, true);

  let rawIds: string[] = [];
  if (Array.isArray(pkg.includedCategoryIdsJson)) {
    rawIds = pkg.includedCategoryIdsJson.filter(
      (id): id is string => typeof id === "string" && id.trim().length > 0,
    );
  } else if (typeof pkg.includedCategoryIdsJson === "string") {
    try {
      const parsed = JSON.parse(pkg.includedCategoryIdsJson);
      if (Array.isArray(parsed)) {
        rawIds = parsed.filter((id): id is string => typeof id === "string");
      }
    } catch {
      rawIds = [];
    }
  }

  let matchedCats: MinimalServiceCategory[];
  if (unlockAll) {
    matchedCats = activeCats;
  } else if (rawIds.length > 0) {
    const idSet = new Set(rawIds);
    matchedCats = activeCats.filter((c) => idSet.has(c.id));
  } else if (norm(pkg.slug).includes("starter") || pkg.sortOrder <= 1) {
    matchedCats = activeCats.filter(isAgarbattiZeroToEndCategory);
  } else if (norm(pkg.slug).includes("pro") || pkg.sortOrder === 2) {
    matchedCats = activeCats.filter(isProGrowthCategory);
  } else {
    matchedCats = activeCats;
  }

  return {
    bundleLabel: pkg.bundleLabel ?? null,
    unlockAllCategories: unlockAll,
    includedCategoryIds: matchedCats.map((c) => c.id),
    includedCategoryNames: matchedCats.map((c) => c.shortTag || c.name),
    includeMarketingSocial,
    allowCsvExport,
  };
}

export function mapPackageToDto(
  pkg: MinimalPackageRow,
  categories: MinimalServiceCategory[],
): PackageDto {
  const scope = resolvePackageAccessScope(pkg, categories);
  return {
    id: pkg.id,
    name: pkg.name,
    slug: pkg.slug,
    tagline: pkg.tagline,
    priceInr: Number(pkg.priceInr),
    validityDays: pkg.validityDays,
    featuresJson: Array.isArray(pkg.featuresJson)
      ? (pkg.featuresJson as string[])
      : [],
    consultationCredits: pkg.consultationCredits,
    liveClassQuota: pkg.liveClassQuota,
    sortOrder: pkg.sortOrder,
    isFeatured: pkg.isFeatured,
    isActive: pkg.isActive,
    bundleLabel: scope.bundleLabel,
    unlockAllCategories: scope.unlockAllCategories,
    includedCategoryIds: scope.includedCategoryIds,
    includedCategoryNames: scope.includedCategoryNames,
    includeMarketingSocial: scope.includeMarketingSocial,
    allowCsvExport: scope.allowCsvExport,
    moduleIds:
      pkg.packageModules?.map((pm) => pm.moduleId) ?? pkg.moduleIds ?? [],
  };
}

export async function getUserEffectiveVendorAccess(
  prisma: DbClient,
  userId: string,
  userRole: string,
): Promise<{
  packageName: string | null;
  bundleLabel: string | null;
  unlockAllCategories: boolean;
  allowedCategoryIds: string[];
  allowedCategoryNamesNorm: Set<string>;
  lockedCategoryNames: string[];
  includeMarketingSocial: boolean;
  allowCsvExport: boolean;
}> {
  const categories = await prisma.serviceCategory.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
  });

  if (userRole === "admin" || userRole === "super_admin") {
    return {
      packageName: "Admin Full Access",
      bundleLabel: "Full Directory Access",
      unlockAllCategories: true,
      allowedCategoryIds: categories.map((c) => c.id),
      allowedCategoryNamesNorm: new Set(
        categories.flatMap((c) =>
          [norm(c.name), ...(c.shortTag ? [norm(c.shortTag)] : [])].filter(
            Boolean,
          ),
        ),
      ),
      lockedCategoryNames: [],
      includeMarketingSocial: true,
      allowCsvExport: true,
    };
  }

  const now = new Date();
  const enrollments = await prisma.enrollment.findMany({
    where: { userId, status: "active" },
    include: { package: true },
    orderBy: { createdAt: "desc" },
  });

  const activePackages = enrollments
    .filter((e) => !e.expiresAt || e.expiresAt > now)
    .map((e) => e.package)
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  if (activePackages.length === 0) {
    return {
      packageName: null,
      bundleLabel: null,
      unlockAllCategories: false,
      allowedCategoryIds: [],
      allowedCategoryNamesNorm: new Set(),
      lockedCategoryNames: categories.map((c) => c.shortTag || c.name),
      includeMarketingSocial: false,
      allowCsvExport: false,
    };
  }

  // Merge access across active enrollments (jitna paisa utna access + any upgrades)
  let unlockAll = false;
  let includeSocial = false;
  let allowCsv = false;
  const allowedIdSet = new Set<string>();
  let highestPkg = activePackages[0]!;

  for (const pkg of activePackages) {
    if (Number(pkg.priceInr) >= Number(highestPkg.priceInr)) {
      highestPkg = pkg;
    }
    const scope = resolvePackageAccessScope(pkg, categories);
    if (scope.unlockAllCategories) unlockAll = true;
    if (scope.includeMarketingSocial) includeSocial = true;
    if (scope.allowCsvExport) allowCsv = true;
    for (const id of scope.includedCategoryIds) {
      allowedIdSet.add(id);
    }
  }

  const allowedCats = unlockAll
    ? categories
    : categories.filter((c) => allowedIdSet.has(c.id));
  const lockedCats = unlockAll
    ? []
    : categories.filter((c) => !allowedIdSet.has(c.id));

  return {
    packageName: highestPkg.name,
    bundleLabel: highestPkg.bundleLabel ?? null,
    unlockAllCategories: unlockAll,
    allowedCategoryIds: allowedCats.map((c) => c.id),
    allowedCategoryNamesNorm: new Set(
      allowedCats.flatMap((c) =>
        [norm(c.name), ...(c.shortTag ? [norm(c.shortTag)] : [])].filter(
          Boolean,
        ),
      ),
    ),
    lockedCategoryNames: lockedCats.map((c) => c.shortTag || c.name),
    includeMarketingSocial: includeSocial,
    allowCsvExport: allowCsv,
  };
}
