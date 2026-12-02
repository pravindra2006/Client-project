import { Hono } from "hono";
import type { WorkerBindings } from "../../../env";
import { requireApiAdmin } from "../../../lib/auth";
import { jsonSuccess } from "../../../lib/http";

export const adminCmsGetRoute = new Hono<{ Bindings: WorkerBindings }>();

adminCmsGetRoute.get("/cms", async (c) => {
  const auth = await requireApiAdmin(c, "/api/admin/cms");
  if (!auth.ok) return auth.response;

  const prisma = auth.ctx.prisma;
  const [
    siteSettings,
    homepageSections,
    navigationItems,
    cmsPages,
    testimonials,
    galleryItems,
  ] = await Promise.all([
    prisma.siteSetting.findMany({ orderBy: { key: "asc" } }),
    prisma.homepageSection.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.navigationItem.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.cmsPage.findMany({ orderBy: { slug: "asc" } }),
    prisma.testimonial.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.galleryItem.findMany({ orderBy: { sortOrder: "asc" } }),
  ]);

  return jsonSuccess(c, {
    siteSettings,
    homepageSections,
    navigationItems,
    cmsPages,
    testimonials,
    galleryItems,
  });
});
