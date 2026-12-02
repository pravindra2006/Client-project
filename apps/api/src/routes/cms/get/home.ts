import { Hono } from "hono";
import type { WorkerBindings } from "../../../env";
import { jsonSuccess, resolvePrismaContext } from "../../../lib/http";

export const cmsGetHomeRoutes = new Hono<{ Bindings: WorkerBindings }>();

cmsGetHomeRoutes.get("/home", async (c) => {
  const { prisma, previewMode } = resolvePrismaContext(c.env);
  if (!prisma) {
    return jsonSuccess(
      c,
      {
        configured: false,
        identity: {},
        mainNav: [],
        footerNav: [],
        categories: [],
        sections: [],
        featuredProducts: [],
        galleryItems: [],
        testimonials: [],
      },
      { meta: { configured: false, sectionCount: 0 } },
    );
  }

  const [
    identityRow,
    navItems,
    categories,
    sections,
    featuredProducts,
    galleryItems,
    testimonials,
  ] = await Promise.all([
    prisma.siteSetting.findUnique({ where: { key: "company_identity" } }),
    prisma.navigationItem.findMany({
      where: { isVisible: true, vertical: { in: ["main", "footer"] } },
      orderBy: { sortOrder: "asc" },
    }),
    prisma.category.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
    }),
    prisma.homepageSection.findMany({
      where: { isVisible: true },
      orderBy: { sortOrder: "asc" },
    }),
    prisma.product.findMany({
      where: { status: "published", isFeatured: true },
      orderBy: { updatedAt: "desc" },
      take: 8,
    }),
    prisma.galleryItem.findMany({
      where: { isVisible: true },
      orderBy: { sortOrder: "asc" },
      take: 8,
    }),
    prisma.testimonial.findMany({
      where: { isVisible: true },
      orderBy: { sortOrder: "asc" },
      take: 6,
    }),
  ]);

  return jsonSuccess(
    c,
    {
      configured: true,
      previewMode,
      identity: identityRow?.valueJson ?? {},
      mainNav: navItems.filter((n) => n.vertical === "main"),
      footerNav: navItems.filter((n) => n.vertical === "footer"),
      categories,
      sections,
      featuredProducts,
      galleryItems,
      testimonials,
    },
    {
      meta: {
        configured: true,
        previewMode,
        sectionCount: sections.length,
        featuredProductCount: featuredProducts.length,
      },
    },
  );
});
