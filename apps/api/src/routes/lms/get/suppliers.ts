import { Hono } from "hono";
import type { WorkerBindings } from "../../../env";
import { getUserEffectiveVendorAccess } from "../../../domains";
import { requireEnrolledStudent } from "../../../lib/auth";
import { jsonSuccess } from "../../../lib/http";

export const lmsGetSuppliersRoutes = new Hono<{ Bindings: WorkerBindings }>();

lmsGetSuppliersRoutes.get("/suppliers", async (c) => {
  const guard = await requireEnrolledStudent(c);
  if (!guard.ok) return guard.response;

  const city = c.req.query("city")?.trim();
  const category = c.req.query("category")?.trim();
  const q = c.req.query("q")?.trim();

  const [access, rawSuppliers, relations] = await Promise.all([
    getUserEffectiveVendorAccess(
      guard.ctx.prisma,
      guard.ctx.user.id,
      guard.ctx.user.role,
    ),
    guard.ctx.prisma.supplierResource.findMany({
      where: {
        isActive: true,
        ...(city ? { city: { equals: city } } : {}),
        ...(category ? { category: { equals: category } } : {}),
        ...(q
          ? {
              OR: [
                { supplierName: { contains: q } },
                { supplySpecialty: { contains: q } },
                { instagramHandle: { contains: q } },
                { city: { contains: q } },
              ],
            }
          : {}),
      },
      orderBy: [{ city: "asc" }, { category: "asc" }, { supplierName: "asc" }],
    }),
    guard.ctx.prisma.vendorCategoryRelation.findMany(),
  ]);

  const relCatByVendor = new Map<string, Set<string>>();
  for (const rel of relations) {
    if (!relCatByVendor.has(rel.vendorId)) {
      relCatByVendor.set(rel.vendorId, new Set());
    }
    relCatByVendor.get(rel.vendorId)!.add(rel.categoryId);
  }
  const allowedIdSet = new Set(access.allowedCategoryIds);

  const suppliers = rawSuppliers
    .filter((s) => {
      if (access.unlockAllCategories) return true;
      const relIds = relCatByVendor.get(s.id);
      if (relIds && Array.from(relIds).some((id) => allowedIdSet.has(id))) {
        return true;
      }
      return access.allowedCategoryNamesNorm.has(
        s.category.trim().toLowerCase(),
      );
    })
    .map((s) =>
      access.includeMarketingSocial
        ? s
        : {
            ...s,
            instagramHandle: null,
            youtubeUrl: null,
            websiteUrl: null,
          },
    );

  const cities = Array.from(
    new Set(
      suppliers.map((s) => s.city).filter((x): x is string => Boolean(x)),
    ),
  ).sort();
  const categories = Array.from(
    new Set(suppliers.map((s) => s.category)),
  ).sort();

  return jsonSuccess(c, {
    suppliers,
    cities,
    categories,
    accessSummary: {
      packageName: access.packageName,
      bundleLabel: access.bundleLabel,
      unlockAllCategories: access.unlockAllCategories,
      lockedCategoryNames: access.lockedCategoryNames,
      includeMarketingSocial: access.includeMarketingSocial,
      allowCsvExport: access.allowCsvExport,
    },
  });
});
