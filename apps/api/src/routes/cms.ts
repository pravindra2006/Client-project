import { Hono } from "hono";
import type { WorkerBindings } from "../env";
import { getDbClientFromEnv } from "../lib/guards";
import { getPreviewPrismaClient } from "../lib/preview-admin";
import { jsonError, jsonSuccess } from "../lib/response";
import { DEFAULT_CONSULTANCY_CONFIG } from "../lib/vendor-directory";

export const cmsRoutes = new Hono<{ Bindings: WorkerBindings }>();

cmsRoutes.get("/shell", async (c) => {
  const realPrisma = getDbClientFromEnv(c.env);
  const previewMode = !realPrisma && c.env.LOCAL_PREVIEW_MODE === "true";
  const prisma = realPrisma ?? (previewMode ? getPreviewPrismaClient() : null);
  if (!prisma) {
    return jsonSuccess(c, {
      configured: false,
      identity: {},
      consultancyConfig: {},
      mainNav: [],
      footerNav: [],
      consultancyNav: [],
      categories: [],
    });
  }

  try {
    const [identityRow, consultancyRow, navItems, categories] =
      await Promise.all([
        prisma.siteSetting.findUnique({ where: { key: "company_identity" } }),
        prisma.siteSetting.findUnique({ where: { key: "consultancy_config" } }),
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
      previewMode,
      identity: identityRow?.valueJson ?? {},
      consultancyConfig: {
        ...DEFAULT_CONSULTANCY_CONFIG,
        ...((consultancyRow?.valueJson as Record<string, unknown>) ?? {}),
      },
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
  const realPrisma = getDbClientFromEnv(c.env);
  const previewMode = !realPrisma && c.env.LOCAL_PREVIEW_MODE === "true";
  const prisma = realPrisma ?? (previewMode ? getPreviewPrismaClient() : null);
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
  const realPrisma = getDbClientFromEnv(c.env);
  const previewMode = !realPrisma && c.env.LOCAL_PREVIEW_MODE === "true";
  const prisma = realPrisma ?? (previewMode ? getPreviewPrismaClient() : null);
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
