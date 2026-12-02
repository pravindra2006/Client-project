import { Hono } from "hono";
import type { WorkerBindings } from "../../../env";
import { jsonSuccess, resolvePrismaContext } from "../../../lib/http";

export const cmsGetPageRoutes = new Hono<{ Bindings: WorkerBindings }>();

cmsGetPageRoutes.get("/page/:slug", async (c) => {
  const slug = c.req.param("slug");
  const { prisma, previewMode } = resolvePrismaContext(c.env);
  if (!prisma) {
    return jsonSuccess(c, {
      configured: false,
      page: null,
      section: null,
      identity: {},
      galleryItems: [],
      testimonials: [],
    });
  }

  const sectionKey = slug === "manufacturing" ? "manufacturing_qc" : slug;
  const [page, section, identityRow, galleryItems, testimonials] =
    await Promise.all([
      prisma.cmsPage.findFirst({ where: { slug, isPublished: true } }),
      prisma.homepageSection.findFirst({
        where: { sectionKey, isVisible: true },
      }),
      prisma.siteSetting.findUnique({ where: { key: "company_identity" } }),
      prisma.galleryItem.findMany({
        where: { isVisible: true },
        orderBy: { sortOrder: "asc" },
      }),
      prisma.testimonial.findMany({
        where: { isVisible: true },
        orderBy: { sortOrder: "asc" },
      }),
    ]);

  return jsonSuccess(c, {
    configured: true,
    previewMode,
    page,
    section,
    identity: identityRow?.valueJson ?? {},
    galleryItems,
    testimonials,
  });
});
