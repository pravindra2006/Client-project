import { Hono } from "hono";
import type { WorkerBindings } from "../env";
import { getDbClientFromEnv } from "../lib/guards";
import { PREVIEW_PACKAGES } from "../lib/preview-data";
import { jsonError, jsonSuccess } from "../lib/response";

export const packagesRoutes = new Hono<{ Bindings: WorkerBindings }>();

packagesRoutes.get("/", async (c) => {
  const prisma = getDbClientFromEnv(c.env);
  if (!prisma) {
    if (c.env.LOCAL_PREVIEW_MODE === "true") {
      return jsonSuccess(
        c,
        { packages: PREVIEW_PACKAGES },
        {
          meta: {
            configured: true,
            previewMode: true,
            count: PREVIEW_PACKAGES.length,
          },
        },
      );
    }
    return jsonSuccess(
      c,
      { packages: [] },
      { meta: { configured: false, count: 0 } },
    );
  }

  try {
    const packages = await prisma.package.findMany({
      where: { isActive: true },
      include: { packageModules: { select: { moduleId: true } } },
      orderBy: { sortOrder: "asc" },
    });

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

    return jsonSuccess(
      c,
      { packages: mapped },
      { meta: { configured: true, count: mapped.length } },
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
