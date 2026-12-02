import { Hono } from "hono";
import type { WorkerBindings } from "../../../env";
import {
  buildVendorTeasers,
  mergeConsultancyConfig,
} from "../../../lib/catalog";
import { jsonSuccess, resolvePrismaContext } from "../../../lib/http";

export const packagesGetListRoutes = new Hono<{ Bindings: WorkerBindings }>();

packagesGetListRoutes.get("/", async (c) => {
  const { prisma, previewMode } = resolvePrismaContext(c.env);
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

  const teasers = buildVendorTeasers(vendorSummaries);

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
      consultancyConfig: mergeConsultancyConfig(configRow?.valueJson),
      directoryPreview: {
        totalVendors: teasers.length,
        cities,
        categories,
        teasers,
      },
    },
    { meta: { configured: true, previewMode, count: mapped.length } },
  );
});
