import { Hono } from "hono";
import type { WorkerBindings } from "../env";
import { getDbClientFromEnv } from "../lib/guards";
import {
  PREVIEW_CATEGORIES,
  PREVIEW_CMS_PAGES,
  PREVIEW_GALLERY,
  PREVIEW_IDENTITY,
  PREVIEW_NAV,
  PREVIEW_PRODUCTS,
  PREVIEW_SECTIONS,
  PREVIEW_TESTIMONIALS,
} from "../lib/preview-data";
import { jsonError, jsonSuccess } from "../lib/response";

export const cmsRoutes = new Hono<{ Bindings: WorkerBindings }>();

cmsRoutes.get("/shell", async (c) => {
  const prisma = getDbClientFromEnv(c.env);
  if (!prisma) {
    if (c.env.LOCAL_PREVIEW_MODE === "true") {
      return jsonSuccess(c, {
        configured: true,
        previewMode: true,
        identity: PREVIEW_IDENTITY,
        mainNav: PREVIEW_NAV.filter((n) => n.vertical === "main"),
        footerNav: PREVIEW_NAV.filter((n) => n.vertical === "footer"),
        consultancyNav: PREVIEW_NAV.filter((n) => n.vertical === "consultancy"),
        categories: PREVIEW_CATEGORIES,
      });
    }
    return jsonSuccess(c, {
      configured: false,
      identity: {},
      mainNav: [],
      footerNav: [],
      consultancyNav: [],
      categories: [],
    });
  }

  try {
    const [identityRow, navItems, categories] = await Promise.all([
      prisma.siteSetting.findUnique({ where: { key: "company_identity" } }),
      prisma.navigationItem.findMany({
        where: { isVisible: true },
        orderBy: { sortOrder: "asc" },
      }),
      prisma.category.findMany({
        where: { isActive: true },
        orderBy: { sortOrder: "asc" },
      }),
    ]);

    return jsonSuccess(c, {
      configured: true,
      identity: identityRow?.valueJson ?? {},
      mainNav: navItems.filter((n) => n.vertical === "main"),
      footerNav: navItems.filter((n) => n.vertical === "footer"),
      consultancyNav: navItems.filter((n) => n.vertical === "consultancy"),
      categories,
    });
  } catch (err) {
    return jsonError(
      c,
      "CMS_SHELL_FAILED",
      err instanceof Error ? err.message : "Failed to load CMS shell.",
      500,
    );
  }
});

cmsRoutes.get("/home", async (c) => {
  const prisma = getDbClientFromEnv(c.env);
  if (!prisma) {
    if (c.env.LOCAL_PREVIEW_MODE === "true") {
      const featured = PREVIEW_PRODUCTS.filter((p) => p.isFeatured);
      return jsonSuccess(
        c,
        {
          configured: true,
          previewMode: true,
          identity: PREVIEW_IDENTITY,
          mainNav: PREVIEW_NAV.filter((n) => n.vertical === "main"),
          footerNav: PREVIEW_NAV.filter((n) => n.vertical === "footer"),
          categories: PREVIEW_CATEGORIES,
          sections: PREVIEW_SECTIONS,
          featuredProducts: featured,
          galleryItems: PREVIEW_GALLERY,
          testimonials: PREVIEW_TESTIMONIALS,
        },
        {
          meta: {
            configured: true,
            previewMode: true,
            sectionCount: PREVIEW_SECTIONS.length,
            featuredProductCount: featured.length,
          },
        },
      );
    }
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

  try {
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
          sectionCount: sections.length,
          featuredProductCount: featuredProducts.length,
        },
      },
    );
  } catch (err) {
    return jsonError(
      c,
      "CMS_HOME_FAILED",
      err instanceof Error ? err.message : "Failed to load homepage CMS.",
      500,
    );
  }
});

cmsRoutes.get("/page/:slug", async (c) => {
  const slug = c.req.param("slug");
  const prisma = getDbClientFromEnv(c.env);
  if (!prisma) {
    if (c.env.LOCAL_PREVIEW_MODE === "true") {
      const sectionKey = slug === "manufacturing" ? "manufacturing_qc" : slug;
      return jsonSuccess(c, {
        configured: true,
        previewMode: true,
        page: PREVIEW_CMS_PAGES[slug] ?? null,
        section:
          PREVIEW_SECTIONS.find((s) => s.sectionKey === sectionKey) ?? null,
        identity: PREVIEW_IDENTITY,
        galleryItems: PREVIEW_GALLERY,
        testimonials: PREVIEW_TESTIMONIALS,
      });
    }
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
    page,
    section,
    identity: identityRow?.valueJson ?? {},
    galleryItems,
    testimonials,
  });
});
