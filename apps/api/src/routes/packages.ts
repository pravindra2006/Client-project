import { Hono } from "hono";
import type { WorkerBindings } from "../env";
import { getDbClientFromEnv } from "../lib/guards";
import { getPreviewPrismaClient } from "../lib/preview-admin";
import { jsonError, jsonSuccess } from "../lib/response";
import { DEFAULT_CONSULTANCY_CONFIG } from "../lib/vendor-directory";

export const packagesRoutes = new Hono<{ Bindings: WorkerBindings }>();

packagesRoutes.get("/", async (c) => {
  const realPrisma = getDbClientFromEnv(c.env);
  const previewMode = !realPrisma && c.env.LOCAL_PREVIEW_MODE === "true";
  const prisma = realPrisma ?? (previewMode ? getPreviewPrismaClient() : null);
  if (!prisma) {
    return jsonSuccess(
      c,
      {
        packages: [],
        consultancyConfig: {},
        directoryPreview: {
          totalVendors: 0,
          cities: [],
          categories: [],
          teasers: [],
        },
      },
      { meta: { configured: false, count: 0 } },
    );
  }

  try {
    const [packages, vendorSummaries, configRow] = await Promise.all([
      prisma.package.findMany({
        where: { isActive: true },
        include: { packageModules: { select: { moduleId: true } } },
        orderBy: { sortOrder: "asc" },
      }),
      // Strictly select non-PII public summary fields ONLY (phone/email/social handles remain locked!)
      prisma.supplierResource.findMany({
        where: { isActive: true },
        select: {
          id: true,
          city: true,
          state: true,
          category: true,
          supplySpecialty: true,
          isVerified: true,
        },
        orderBy: [{ city: "asc" }, { category: "asc" }],
      }),
      prisma.siteSetting.findUnique({ where: { key: "consultancy_config" } }),
    ]);

    const mapped = packages.map((pkg) => ({
      id: pkg.id,
      name: pkg.name,
      slug: pkg.slug,
      tagline: pkg.tagline,
      priceInr: Number(pkg.priceInr),
      validityDays: pkg.validityDays,
      featuresJson: pkg.featuresJson,
      consultationCredits: pkg.consultationCredits,
      liveClassQuota: pkg.liveClassQuota,
      sortOrder: pkg.sortOrder,
      isFeatured: pkg.isFeatured,
      isActive: pkg.isActive,
      moduleIds: pkg.packageModules.map((pm) => pm.moduleId),
    }));

    const teasers = vendorSummaries.map((v, idx) => ({
      id: v.id,
      city: v.city ?? "India",
      state: v.state ?? "",
      category: v.category,
      specialtySummary: v.supplySpecialty ?? v.category,
      lockedPhonePreview: `+91 ••••• •••${String((idx + 17) * 3).slice(-2)}`,
      lockedSocialPreview: `@•••••••• (${v.city ?? "Verified"})`,
      isVerified: v.isVerified,
    }));

    const cities = Array.from(
      new Set(teasers.map((t) => t.city).filter(Boolean)),
    ).sort();
    const categories = Array.from(
      new Set(teasers.map((t) => t.category).filter(Boolean)),
    ).sort();

    return jsonSuccess(
      c,
      {
        packages: mapped,
        consultancyConfig: {
          ...DEFAULT_CONSULTANCY_CONFIG,
          ...((configRow?.valueJson as Record<string, unknown>) ?? {}),
        },
        directoryPreview: {
          totalVendors: teasers.length,
          cities,
          categories,
          teasers,
        },
      },
      { meta: { configured: true, previewMode, count: mapped.length } },
    );
  } catch (err) {
    return jsonError(
      c,
      "PACKAGES_FETCH_FAILED",
      err instanceof Error ? err.message : "Failed to load packages.",
      500,
    );
  }
});
