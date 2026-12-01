import { Hono } from "hono";
import { z } from "zod";
import { parseCsvRecords, toCsv } from "@devashish/shared";
import type { WorkerBindings } from "../env";
import type { Prisma } from "../generated/prisma/client";
import { recordAdminActivity } from "../lib/audit";
import { requireApiAdmin } from "../lib/guards";
import { putPreviewMediaObject } from "../lib/preview-admin";
import { refundRazorpayPayment } from "../lib/razorpay";
import { jsonError, jsonSuccess } from "../lib/response";
import { DEFAULT_CONSULTANCY_CONFIG } from "../lib/vendor-directory";

export const adminRoutes = new Hono<{ Bindings: WorkerBindings }>();

// 1. Executive KPIs
adminRoutes.get("/overview", async (c) => {
  const auth = await requireApiAdmin(c, "/api/admin/overview");
  if (!auth.ok) return auth.response;

  const prisma = auth.ctx.prisma;
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  const [
    totalProducts,
    newEnquiries,
    activePaidStudents,
    monthlyPayments,
    upcomingLiveClasses,
    recentLogs,
  ] = await Promise.all([
    prisma.product.count(),
    prisma.enquiry.count({ where: { status: "new" } }),
    prisma.enrollment.count({
      where: {
        status: "active",
        OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
      },
    }),
    prisma.payment.findMany({
      where: { status: "captured", verifiedAt: { gte: monthStart } },
      select: { amountPaise: true },
    }),
    prisma.liveClass.count({
      where: {
        status: { in: ["scheduled", "live"] },
        scheduledAt: { gte: now },
      },
    }),
    prisma.activityLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
  ]);

  const monthlyRevenueInr = Math.round(
    monthlyPayments.reduce((s, r) => s + r.amountPaise, 0) / 100,
  );

  return jsonSuccess(c, {
    totalProducts,
    newEnquiries,
    activePaidStudents,
    monthlyRevenueInr,
    upcomingLiveClasses,
    recentLogs,
  });
});

// 2. Website CMS CRUD
const cmsMutationSchema = z.discriminatedUnion("entity", [
  z.object({
    entity: z.literal("site_setting"),
    key: z.string().trim().min(2).max(100),
    groupName: z.string().trim().min(2).max(60).optional().default("general"),
    valueJson: z.record(z.string(), z.unknown()),
  }),
  z.object({
    entity: z.literal("homepage_section"),
    sectionKey: z.string().trim().min(2).max(80),
    title: z.string().trim().min(2).max(160),
    contentJson: z.record(z.string(), z.unknown()),
    sortOrder: z.number().int().min(0).max(500),
    isVisible: z.boolean(),
  }),
  z.object({
    entity: z.literal("reorder_sections"),
    orderedIds: z.array(z.string().uuid()).min(1),
  }),
  z.object({
    entity: z.literal("navigation_item"),
    id: z.string().uuid().optional(),
    vertical: z.enum(["main", "consultancy", "footer"]),
    label: z.string().trim().min(1).max(80),
    href: z.string().trim().min(1).max(200),
    sortOrder: z.number().int().min(0).max(500),
    isVisible: z.boolean(),
    openInNewTab: z.boolean().optional().default(false),
  }),
  z.object({
    entity: z.literal("cms_page"),
    slug: z.string().trim().min(2).max(100),
    vertical: z.enum(["main", "consultancy"]).optional().default("main"),
    title: z.string().trim().min(2).max(160),
    contentJson: z.record(z.string(), z.unknown()),
    seoTitle: z.string().trim().max(160).nullable().optional(),
    seoDescription: z.string().trim().max(320).nullable().optional(),
    isPublished: z.boolean(),
  }),
  z.object({
    entity: z.literal("testimonial"),
    id: z.string().uuid().optional(),
    clientName: z.string().trim().min(2).max(120),
    companyName: z.string().trim().max(160).optional().default(""),
    location: z.string().trim().max(100).nullable().optional(),
    quote: z.string().trim().min(5).max(1000),
    rating: z.number().int().min(1).max(5).optional().default(5),
    isVisible: z.boolean().optional().default(true),
  }),
  z.object({
    entity: z.literal("gallery_item"),
    id: z.string().uuid().optional(),
    title: z.string().trim().min(2).max(160),
    caption: z.string().trim().max(300).nullable().optional(),
    altText: z.string().trim().min(3).max(240),
    mediaUrl: z.string().trim().min(1).max(500),
    mediaType: z.enum(["image", "video"]).optional().default("image"),
    category: z.string().trim().min(2).max(60).optional().default("factory"),
    sortOrder: z.number().int().min(0).max(500).optional().default(0),
    isVisible: z.boolean().optional().default(true),
  }),
]);

adminRoutes.get("/cms", async (c) => {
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

adminRoutes.put("/cms", async (c) => {
  const auth = await requireApiAdmin(c, "/api/admin/cms");
  if (!auth.ok) return auth.response;

  const parsed = cmsMutationSchema.safeParse(
    await c.req.json().catch(() => null),
  );
  if (!parsed.success) {
    return jsonError(
      c,
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Invalid CMS payload.",
      400,
    );
  }

  const prisma = auth.ctx.prisma;
  const p = parsed.data;

  switch (p.entity) {
    case "site_setting": {
      const data = await prisma.siteSetting.upsert({
        where: { key: p.key },
        update: {
          groupName: p.groupName,
          valueJson: p.valueJson as Prisma.InputJsonValue,
          updatedBy: auth.ctx.user.id,
        },
        create: {
          key: p.key,
          groupName: p.groupName,
          valueJson: p.valueJson as Prisma.InputJsonValue,
          updatedBy: auth.ctx.user.id,
        },
      });
      await recordAdminActivity(prisma, {
        actorId: auth.ctx.user.id,
        action: "UPSERT_SITE_SETTING",
        entityType: "site_settings",
        entityId: data.id,
        diffJson: { key: p.key },
      });
      return jsonSuccess(c, data);
    }

    case "homepage_section": {
      const data = await prisma.homepageSection.upsert({
        where: { sectionKey: p.sectionKey },
        update: {
          title: p.title,
          contentJson: p.contentJson as Prisma.InputJsonValue,
          sortOrder: p.sortOrder,
          isVisible: p.isVisible,
        },
        create: {
          sectionKey: p.sectionKey,
          title: p.title,
          contentJson: p.contentJson as Prisma.InputJsonValue,
          sortOrder: p.sortOrder,
          isVisible: p.isVisible,
        },
      });
      await recordAdminActivity(prisma, {
        actorId: auth.ctx.user.id,
        action: "UPSERT_HOMEPAGE_SECTION",
        entityType: "homepage_sections",
        entityId: data.id,
      });
      return jsonSuccess(c, data);
    }

    case "reorder_sections": {
      await prisma.$transaction(
        p.orderedIds.map((id, idx) =>
          prisma.homepageSection.update({
            where: { id },
            data: { sortOrder: idx + 1 },
          }),
        ),
      );
      return jsonSuccess(c, { reordered: true });
    }

    case "navigation_item": {
      const payload = {
        vertical: p.vertical,
        label: p.label,
        href: p.href,
        sortOrder: p.sortOrder,
        isVisible: p.isVisible,
        openInNewTab: p.openInNewTab,
      };
      const data = p.id
        ? await prisma.navigationItem.update({
            where: { id: p.id },
            data: payload,
          })
        : await prisma.navigationItem.create({ data: payload });
      return jsonSuccess(c, data);
    }

    case "cms_page": {
      const data = await prisma.cmsPage.upsert({
        where: { slug: p.slug },
        update: {
          vertical: p.vertical,
          title: p.title,
          contentJson: p.contentJson as Prisma.InputJsonValue,
          seoTitle: p.seoTitle ?? null,
          seoDescription: p.seoDescription ?? null,
          isPublished: p.isPublished,
        },
        create: {
          slug: p.slug,
          vertical: p.vertical,
          title: p.title,
          contentJson: p.contentJson as Prisma.InputJsonValue,
          seoTitle: p.seoTitle ?? null,
          seoDescription: p.seoDescription ?? null,
          isPublished: p.isPublished,
        },
      });
      return jsonSuccess(c, data);
    }

    case "testimonial": {
      const payload = {
        clientName: p.clientName,
        companyName: p.companyName,
        location: p.location ?? null,
        quote: p.quote,
        rating: p.rating,
        isVisible: p.isVisible,
      };
      const data = p.id
        ? await prisma.testimonial.update({
            where: { id: p.id },
            data: payload,
          })
        : await prisma.testimonial.create({ data: payload });
      return jsonSuccess(c, data);
    }

    case "gallery_item": {
      const payload = {
        title: p.title,
        caption: p.caption ?? null,
        altText: p.altText,
        mediaUrl: p.mediaUrl,
        mediaType: p.mediaType,
        category: p.category,
        sortOrder: p.sortOrder,
        isVisible: p.isVisible,
      };
      const data = p.id
        ? await prisma.galleryItem.update({
            where: { id: p.id },
            data: payload,
          })
        : await prisma.galleryItem.create({ data: payload });
      return jsonSuccess(c, data);
    }
  }
});

adminRoutes.delete("/cms", async (c) => {
  const auth = await requireApiAdmin(c, "/api/admin/cms");
  if (!auth.ok) return auth.response;

  const entity = c.req.query("entity");
  const id = c.req.query("id");
  if (!id) return jsonError(c, "INVALID_DELETE", "id is required", 400);

  const prisma = auth.ctx.prisma;
  if (entity === "navigation_items") {
    await prisma.navigationItem.delete({ where: { id } });
  } else if (entity === "testimonials") {
    await prisma.testimonial.delete({ where: { id } });
  } else if (entity === "gallery_items") {
    await prisma.galleryItem.delete({ where: { id } });
  } else if (entity === "cms_pages") {
    await prisma.cmsPage.delete({ where: { id } });
  } else {
    return jsonError(c, "INVALID_DELETE", "Unsupported entity", 400);
  }

  return jsonSuccess(c, { deleted: true, id });
});

// 3. Products & Categories
const productMutationSchema = z.discriminatedUnion("entity", [
  z.object({
    entity: z.literal("category"),
    name: z.string().trim().min(2).max(120),
    slug: z.string().trim().min(2).max(120),
    description: z.string().trim().max(500).nullable().optional(),
    imageUrl: z.string().trim().max(500).nullable().optional(),
    sortOrder: z.number().int().min(0).optional().default(0),
    isActive: z.boolean().optional().default(true),
  }),
  z.object({
    entity: z.literal("product"),
    categoryId: z.string().uuid(),
    name: z.string().trim().min(2).max(180),
    slug: z.string().trim().min(2).max(180),
    sku: z.string().trim().min(2).max(80),
    fragranceFamily: z.string().trim().max(100).optional().default(""),
    industries: z.array(z.string().trim()).optional().default([]),
    shortDescription: z.string().trim().max(500).nullable().optional(),
    description: z.string().trim().max(5000).nullable().optional(),
    moq: z.string().trim().max(100).optional().default(""),
    packagingSizes: z.array(z.string().trim()).optional().default([]),
    specificationsJson: z.record(z.string(), z.unknown()).optional(),
    imagesJson: z
      .array(z.object({ url: z.string(), alt: z.string() }))
      .optional(),
    priceInr: z.number().nonnegative().nullable().optional(),
    showPrice: z.boolean().optional().default(false),
    isFeatured: z.boolean().optional().default(false),
    status: z
      .enum(["draft", "published", "archived"])
      .optional()
      .default("draft"),
  }),
  z.object({
    entity: z.literal("bulk_import"),
    csvText: z.string().min(5),
  }),
]);

adminRoutes.get("/products", async (c) => {
  const auth = await requireApiAdmin(c, "/api/admin/products");
  if (!auth.ok) return auth.response;

  const format = c.req.query("format");
  const [categories, products] = await Promise.all([
    auth.ctx.prisma.category.findMany({ orderBy: { sortOrder: "asc" } }),
    auth.ctx.prisma.product.findMany({ orderBy: { updatedAt: "desc" } }),
  ]);

  if (format === "csv") {
    const csv = toCsv(
      [
        "sku",
        "name",
        "slug",
        "category_id",
        "fragrance_family",
        "industries",
        "moq",
        "price_inr",
        "show_price",
        "is_featured",
        "status",
      ],
      products.map((p) => [
        p.sku,
        p.name,
        p.slug,
        p.categoryId,
        p.fragranceFamily,
        p.industries.join("|"),
        p.moq,
        p.priceInr ? Number(p.priceInr) : null,
        p.showPrice,
        p.isFeatured,
        p.status,
      ]),
    );
    return new Response(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="products-export.csv"',
      },
    });
  }

  return jsonSuccess(c, { categories, products });
});

adminRoutes.post("/products", async (c) => {
  const auth = await requireApiAdmin(c, "/api/admin/products");
  if (!auth.ok) return auth.response;

  const parsed = productMutationSchema.safeParse(
    await c.req.json().catch(() => null),
  );
  if (!parsed.success) {
    return jsonError(
      c,
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Invalid product payload.",
      400,
    );
  }

  const prisma = auth.ctx.prisma;
  const p = parsed.data;

  if (p.entity === "category") {
    const cat = await prisma.category.upsert({
      where: { slug: p.slug },
      update: {
        name: p.name,
        description: p.description ?? null,
        ...(p.imageUrl !== undefined ? { imageUrl: p.imageUrl } : {}),
        sortOrder: p.sortOrder,
        isActive: p.isActive,
      },
      create: {
        name: p.name,
        slug: p.slug,
        description: p.description ?? null,
        imageUrl: p.imageUrl ?? null,
        sortOrder: p.sortOrder,
        isActive: p.isActive,
      },
    });
    return jsonSuccess(c, cat, { status: 201 });
  }

  if (p.entity === "bulk_import") {
    const records = parseCsvRecords(p.csvText).filter(
      (r) => r.sku && r.name && r.slug && r.category_id,
    );
    if (records.length === 0) {
      return jsonError(c, "INVALID_CSV", "No valid product rows found.", 400);
    }

    for (const r of records) {
      await prisma.product.upsert({
        where: { sku: r.sku! },
        update: {
          name: r.name!,
          slug: r.slug!,
          categoryId: r.category_id!,
          fragranceFamily: r.fragrance_family ?? "",
          industries: r.industries
            ? r.industries
                .split("|")
                .map((s) => s.trim())
                .filter(Boolean)
            : [],
          moq: r.moq ?? "",
          status:
            r.status === "published" || r.status === "archived"
              ? r.status
              : "draft",
        },
        create: {
          sku: r.sku!,
          name: r.name!,
          slug: r.slug!,
          categoryId: r.category_id!,
          fragranceFamily: r.fragrance_family ?? "",
          industries: r.industries
            ? r.industries
                .split("|")
                .map((s) => s.trim())
                .filter(Boolean)
            : [],
          moq: r.moq ?? "",
          status:
            r.status === "published" || r.status === "archived"
              ? r.status
              : "draft",
        },
      });
    }

    return jsonSuccess(c, { importedCount: records.length }, { status: 201 });
  }

  const prod = await prisma.product.upsert({
    where: { sku: p.sku },
    update: {
      categoryId: p.categoryId,
      name: p.name,
      slug: p.slug,
      fragranceFamily: p.fragranceFamily,
      industries: p.industries,
      shortDescription: p.shortDescription ?? null,
      description: p.description ?? null,
      moq: p.moq,
      packagingSizes: p.packagingSizes,
      ...(p.specificationsJson
        ? { specificationsJson: p.specificationsJson as Prisma.InputJsonValue }
        : {}),
      ...(p.imagesJson
        ? { imagesJson: p.imagesJson as Prisma.InputJsonValue }
        : {}),
      priceInr: p.priceInr ?? null,
      showPrice: p.showPrice,
      isFeatured: p.isFeatured,
      status: p.status,
    },
    create: {
      categoryId: p.categoryId,
      name: p.name,
      slug: p.slug,
      sku: p.sku,
      fragranceFamily: p.fragranceFamily,
      industries: p.industries,
      shortDescription: p.shortDescription ?? null,
      description: p.description ?? null,
      moq: p.moq,
      packagingSizes: p.packagingSizes,
      specificationsJson: (p.specificationsJson ?? {}) as Prisma.InputJsonValue,
      imagesJson: (p.imagesJson ?? []) as Prisma.InputJsonValue,
      priceInr: p.priceInr ?? null,
      showPrice: p.showPrice,
      isFeatured: p.isFeatured,
      status: p.status,
    },
  });

  await recordAdminActivity(prisma, {
    actorId: auth.ctx.user.id,
    action: "UPSERT_PRODUCT",
    entityType: "products",
    entityId: prod.id,
    diffJson: { sku: prod.sku, status: prod.status },
  });

  return jsonSuccess(c, prod, { status: 201 });
});

adminRoutes.delete("/products", async (c) => {
  const auth = await requireApiAdmin(c, "/api/admin/products");
  if (!auth.ok) return auth.response;

  const id = c.req.query("id");
  const entity = c.req.query("entity") ?? "product";
  if (!id) return jsonError(c, "VALIDATION_ERROR", "id required", 400);

  if (entity === "category") {
    await auth.ctx.prisma.category.delete({ where: { id } });
  } else {
    await auth.ctx.prisma.product.delete({ where: { id } });
  }

  return jsonSuccess(c, { deleted: true, id });
});

// 4. B2B Enquiries CRM
adminRoutes.get("/enquiries", async (c) => {
  const auth = await requireApiAdmin(c, "/api/admin/enquiries");
  if (!auth.ok) return auth.response;

  const format = c.req.query("format");
  const enquiries = await auth.ctx.prisma.enquiry.findMany({
    orderBy: { createdAt: "desc" },
  });

  if (format === "csv") {
    const csv = toCsv(
      [
        "id",
        "created_at",
        "name",
        "company_name",
        "business_type",
        "email",
        "phone",
        "city",
        "quantity_req",
        "status",
        "internal_notes",
      ],
      enquiries.map((e) => [
        e.id,
        e.createdAt.toISOString(),
        e.name,
        e.companyName,
        e.businessType,
        e.email,
        e.phone,
        e.city,
        e.quantityReq,
        e.status,
        e.internalNotes,
      ]),
    );
    return new Response(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="b2b-enquiries.csv"',
      },
    });
  }

  return jsonSuccess(c, { enquiries });
});

adminRoutes.patch("/enquiries", async (c) => {
  const auth = await requireApiAdmin(c, "/api/admin/enquiries");
  if (!auth.ok) return auth.response;

  const parsed = z
    .object({
      id: z.string().uuid(),
      status: z.enum(["new", "contacted", "quoted", "won", "lost"]).optional(),
      internalNotes: z.string().max(3000).nullable().optional(),
    })
    .safeParse(await c.req.json().catch(() => null));

  if (!parsed.success) {
    return jsonError(c, "VALIDATION_ERROR", "Invalid enquiry update.", 400);
  }

  const updated = await auth.ctx.prisma.enquiry.update({
    where: { id: parsed.data.id },
    data: {
      ...(parsed.data.status ? { status: parsed.data.status } : {}),
      ...(parsed.data.internalNotes !== undefined
        ? { internalNotes: parsed.data.internalNotes }
        : {}),
    },
  });

  await recordAdminActivity(auth.ctx.prisma, {
    actorId: auth.ctx.user.id,
    action: "UPDATE_ENQUIRY_CRM",
    entityType: "enquiries",
    entityId: updated.id,
  });

  return jsonSuccess(c, updated);
});

// 5. Consultancy & LMS Manager + Private R2 Upload
adminRoutes.get("/consultancy", async (c) => {
  const auth = await requireApiAdmin(c, "/api/admin/consultancy");
  if (!auth.ok) return auth.response;

  const prisma = auth.ctx.prisma;
  const [
    configRow,
    packages,
    modules,
    lessons,
    resources,
    suppliers,
    liveClasses,
    bookings,
  ] = await Promise.all([
    prisma.siteSetting.findUnique({ where: { key: "consultancy_config" } }),
    prisma.package.findMany({
      include: { packageModules: true },
      orderBy: { sortOrder: "asc" },
    }),
    prisma.module.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.lesson.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.lessonResource.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.supplierResource.findMany({
      orderBy: [{ city: "asc" }, { category: "asc" }, { supplierName: "asc" }],
    }),
    prisma.liveClass.findMany({ orderBy: { scheduledAt: "asc" } }),
    prisma.consultationBooking.findMany({ orderBy: { slotAt: "desc" } }),
  ]);

  return jsonSuccess(c, {
    consultancyConfig: {
      ...DEFAULT_CONSULTANCY_CONFIG,
      ...((configRow?.valueJson as Record<string, unknown>) ?? {}),
    },
    packages: packages.map((p) => ({ ...p, priceInr: Number(p.priceInr) })),
    modules,
    lessons,
    resources,
    suppliers,
    liveClasses,
    bookings,
  });
});

adminRoutes.post("/consultancy", async (c) => {
  const auth = await requireApiAdmin(c, "/api/admin/consultancy");
  if (!auth.ok) return auth.response;

  const schema = z.discriminatedUnion("entity", [
    z.object({
      entity: z.literal("consultancy_config"),
      config: z.record(z.string(), z.unknown()),
    }),
    z.object({
      entity: z.literal("package"),
      id: z.string().uuid().optional(),
      name: z.string().trim().min(2),
      slug: z.string().trim().min(2),
      tagline: z.string().trim().nullable().optional(),
      priceInr: z.number().nonnegative(),
      validityDays: z.number().int().positive().nullable().optional(),
      featuresJson: z.array(z.string()).optional().default([]),
      consultationCredits: z.number().int().min(0).optional().default(0),
      liveClassQuota: z.number().int().min(0).optional().default(0),
      sortOrder: z.number().int().min(0).optional().default(0),
      moduleIds: z.array(z.string().uuid()).optional().default([]),
      isFeatured: z.boolean().optional().default(false),
      isActive: z.boolean().optional().default(true),
    }),
    z.object({
      entity: z.literal("module"),
      id: z.string().uuid().optional(),
      moduleNumber: z.number().int().min(1).max(100),
      title: z.string().trim().min(2),
      summary: z.string().nullable().optional(),
      sortOrder: z.number().int().min(0).optional().default(0),
      isPublished: z.boolean().optional().default(true),
    }),
    z.object({
      entity: z.literal("lesson"),
      id: z.string().uuid().optional(),
      moduleId: z.string().uuid(),
      title: z.string().trim().min(2),
      durationMinutes: z.number().int().min(0).nullable().optional(),
      videoPath: z.string().nullable().optional(),
      contentMd: z.string().nullable().optional(),
      sortOrder: z.number().int().min(0).optional().default(0),
      isPublished: z.boolean().optional().default(true),
    }),
    z.object({
      entity: z.literal("lesson_resource"),
      lessonId: z.string().uuid(),
      moduleId: z.string().uuid(),
      title: z.string().trim().min(2),
      resourceType: z.enum(["pdf", "spreadsheet", "video", "link"]),
      storagePath: z.string().nullable().optional(),
      externalUrl: z.string().nullable().optional(),
    }),
    z.object({
      entity: z.literal("supplier"),
      id: z.string().uuid().optional(),
      supplierName: z.string().trim().min(2),
      category: z.string().trim().min(2),
      city: z.string().nullable().optional(),
      state: z.string().nullable().optional(),
      contactPerson: z.string().nullable().optional(),
      phone: z.string().nullable().optional(),
      whatsappNumber: z.string().nullable().optional(),
      email: z.string().nullable().optional(),
      instagramHandle: z.string().nullable().optional(),
      youtubeHandle: z.string().nullable().optional(),
      websiteUrl: z.string().nullable().optional(),
      supplySpecialty: z.string().nullable().optional(),
      moqNotes: z.string().nullable().optional(),
      rating: z.number().min(1).max(5).nullable().optional(),
      isVerified: z.boolean().optional().default(true),
      isActive: z.boolean().optional().default(true),
    }),
    z.object({
      entity: z.literal("live_class"),
      id: z.string().uuid().optional(),
      packageId: z.string().uuid(),
      title: z.string().trim().min(2),
      description: z.string().nullable().optional(),
      scheduledAt: z.string().datetime(),
      meetingUrl: z.string().url(),
      status: z
        .enum(["scheduled", "live", "completed", "cancelled"])
        .optional()
        .default("scheduled"),
    }),
    z.object({
      entity: z.literal("booking_status"),
      id: z.string().uuid(),
      status: z.enum(["pending", "confirmed", "completed", "cancelled"]),
      meetingUrl: z.string().nullable().optional(),
      notes: z.string().nullable().optional(),
    }),
  ]);

  const parsed = schema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return jsonError(
      c,
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Invalid consultancy payload.",
      400,
    );
  }

  const prisma = auth.ctx.prisma;
  const p = parsed.data;

  if (p.entity === "consultancy_config") {
    const saved = await prisma.siteSetting.upsert({
      where: { key: "consultancy_config" },
      update: {
        groupName: "consultancy",
        valueJson: p.config as Prisma.InputJsonValue,
        updatedBy: auth.ctx.user.id,
      },
      create: {
        key: "consultancy_config",
        groupName: "consultancy",
        valueJson: p.config as Prisma.InputJsonValue,
        updatedBy: auth.ctx.user.id,
      },
    });
    await recordAdminActivity(prisma, {
      actorId: auth.ctx.user.id,
      action: "UPDATE_CONSULTANCY_CONFIG",
      entityType: "site_settings",
      entityId: saved.id,
    });
    return jsonSuccess(c, saved);
  }

  if (p.entity === "package") {
    const pkg = await prisma.$transaction(async (tx) => {
      const data = {
        name: p.name,
        slug: p.slug,
        tagline: p.tagline ?? null,
        priceInr: p.priceInr,
        validityDays: p.validityDays ?? null,
        featuresJson: p.featuresJson as unknown as Prisma.InputJsonValue,
        consultationCredits: p.consultationCredits,
        liveClassQuota: p.liveClassQuota,
        sortOrder: p.sortOrder,
        isFeatured: p.isFeatured,
        isActive: p.isActive,
      };
      const saved = p.id
        ? await tx.package.update({ where: { id: p.id }, data })
        : await tx.package.upsert({
            where: { slug: p.slug },
            update: data,
            create: data,
          });
      await tx.packageModule.deleteMany({ where: { packageId: saved.id } });
      if (p.moduleIds.length > 0) {
        await tx.packageModule.createMany({
          data: p.moduleIds.map((moduleId) => ({
            packageId: saved.id,
            moduleId,
          })),
        });
      }
      return saved;
    });
    return jsonSuccess(c, pkg, { status: 201 });
  }

  if (p.entity === "module") {
    const data = {
      moduleNumber: p.moduleNumber,
      title: p.title,
      summary: p.summary ?? null,
      sortOrder: p.sortOrder,
      isPublished: p.isPublished,
    };
    const mod = p.id
      ? await prisma.module.update({ where: { id: p.id }, data })
      : await prisma.module.upsert({
          where: { moduleNumber: p.moduleNumber },
          update: data,
          create: data,
        });
    return jsonSuccess(c, mod, { status: 201 });
  }

  if (p.entity === "lesson") {
    const data = {
      moduleId: p.moduleId,
      title: p.title,
      durationMinutes: p.durationMinutes ?? null,
      videoPath: p.videoPath ?? null,
      contentMd: p.contentMd ?? null,
      sortOrder: p.sortOrder,
      isPublished: p.isPublished,
    };
    const lesson = p.id
      ? await prisma.lesson.update({ where: { id: p.id }, data })
      : await prisma.lesson.create({ data });
    return jsonSuccess(c, lesson, { status: 201 });
  }

  if (p.entity === "lesson_resource") {
    const res = await prisma.lessonResource.create({
      data: {
        lessonId: p.lessonId,
        moduleId: p.moduleId,
        title: p.title,
        resourceType: p.resourceType,
        storagePath: p.storagePath ?? null,
        externalUrl: p.externalUrl ?? null,
      },
    });
    return jsonSuccess(c, res, { status: 201 });
  }

  if (p.entity === "supplier") {
    const data = {
      supplierName: p.supplierName,
      category: p.category,
      city: p.city ?? null,
      state: p.state ?? null,
      contactPerson: p.contactPerson ?? null,
      phone: p.phone ?? null,
      whatsappNumber: p.whatsappNumber ?? null,
      email: p.email ?? null,
      instagramHandle: p.instagramHandle ?? null,
      youtubeHandle: p.youtubeHandle ?? null,
      websiteUrl: p.websiteUrl ?? null,
      supplySpecialty: p.supplySpecialty ?? null,
      moqNotes: p.moqNotes ?? null,
      rating: p.rating ?? 4.8,
      isVerified: p.isVerified,
      isActive: p.isActive,
    };
    const sup = p.id
      ? await prisma.supplierResource.update({ where: { id: p.id }, data })
      : await prisma.supplierResource.create({ data });
    await recordAdminActivity(prisma, {
      actorId: auth.ctx.user.id,
      action: p.id ? "UPDATE_SUPPLIER_VENDOR" : "CREATE_SUPPLIER_VENDOR",
      entityType: "supplier_resources",
      entityId: sup.id,
    });
    return jsonSuccess(c, sup, { status: 201 });
  }

  if (p.entity === "live_class") {
    const data = {
      packageId: p.packageId,
      title: p.title,
      description: p.description ?? null,
      scheduledAt: new Date(p.scheduledAt),
      meetingUrl: p.meetingUrl,
      status: p.status,
    };
    const cls = p.id
      ? await prisma.liveClass.update({ where: { id: p.id }, data })
      : await prisma.liveClass.create({ data });
    return jsonSuccess(c, cls, { status: 201 });
  }

  const booking = await prisma.consultationBooking.update({
    where: { id: p.id },
    data: {
      status: p.status,
      ...(p.meetingUrl !== undefined ? { meetingUrl: p.meetingUrl } : {}),
      ...(p.notes !== undefined ? { notes: p.notes } : {}),
    },
  });
  return jsonSuccess(c, booking);
});

adminRoutes.delete("/consultancy", async (c) => {
  const auth = await requireApiAdmin(c, "/api/admin/consultancy");
  if (!auth.ok) return auth.response;

  const entity = c.req.query("entity");
  const id = c.req.query("id");
  if (!id) return jsonError(c, "VALIDATION_ERROR", "id is required", 400);

  const prisma = auth.ctx.prisma;
  if (entity === "package") {
    await prisma.package.delete({ where: { id } });
  } else if (entity === "supplier") {
    await prisma.supplierResource.delete({ where: { id } });
  } else if (entity === "module") {
    await prisma.module.delete({ where: { id } });
  } else if (entity === "lesson") {
    await prisma.lesson.delete({ where: { id } });
  } else if (entity === "lesson_resource") {
    await prisma.lessonResource.delete({ where: { id } });
  } else if (entity === "live_class") {
    await prisma.liveClass.delete({ where: { id } });
  } else {
    return jsonError(
      c,
      "INVALID_DELETE",
      "Unsupported consultancy entity",
      400,
    );
  }

  await recordAdminActivity(prisma, {
    actorId: auth.ctx.user.id,
    action: `DELETE_CONSULTANCY_${entity.toUpperCase()}`,
    entityType: entity,
    entityId: id,
  });

  return jsonSuccess(c, { deleted: true, id });
});

// Direct Admin Upload into Cloudflare R2 Private/Public Buckets
adminRoutes.post("/storage/upload", async (c) => {
  const auth = await requireApiAdmin(c, "/api/admin/storage/upload");
  if (!auth.ok) return auth.response;

  const form = await c.req.formData().catch(() => null);
  const file = form?.get("file");
  const bucketChoice = form?.get("bucket");

  if (!(file instanceof File)) {
    return jsonError(c, "VALIDATION_ERROR", "File upload missing.", 400);
  }

  const isPublic = bucketChoice === "public";
  const maxBytes = isPublic ? 10 * 1024 * 1024 : 50 * 1024 * 1024;
  if (file.size > maxBytes) {
    return jsonError(
      c,
      "FILE_TOO_LARGE",
      `File exceeds maximum size (${isPublic ? "10 MB" : "50 MB"}).`,
      400,
    );
  }

  if (isPublic) {
    const allowedMime = ["image/jpeg", "image/png", "image/webp", "image/avif"];
    if (file.type && !allowedMime.includes(file.type)) {
      return jsonError(
        c,
        "UNSUPPORTED_IMAGE_TYPE",
        "Please upload JPG, PNG, WebP, or AVIF product images (1:1 or 4:5 supported).",
        400,
      );
    }
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const key = `${Date.now()}-${safeName}`;
  const buffer = await file.arrayBuffer();
  const contentType = file.type || "application/octet-stream";

  const bucket = isPublic ? c.env.R2_PUBLIC : c.env.R2_PRIVATE;
  if (bucket) {
    await bucket.put(key, buffer, {
      httpMetadata: { contentType },
    });
  } else if (
    isPublic &&
    !c.env.DATABASE_URL &&
    c.env.LOCAL_PREVIEW_MODE === "true"
  ) {
    putPreviewMediaObject(key, buffer, contentType);
  } else {
    return jsonError(
      c,
      "STORAGE_NOT_CONFIGURED",
      "Target R2 bucket binding not configured.",
      503,
    );
  }

  await recordAdminActivity(auth.ctx.prisma, {
    actorId: auth.ctx.user.id,
    action: "UPLOAD_R2_OBJECT",
    entityType: isPublic ? "R2_PUBLIC" : "R2_PRIVATE",
    entityId: key,
  });

  return jsonSuccess(
    c,
    {
      key,
      publicUrl: isPublic ? `/api/storage/public/${key}` : null,
    },
    { status: 201 },
  );
});

// 6. Students & Enrollments
adminRoutes.get("/students", async (c) => {
  const auth = await requireApiAdmin(c, "/api/admin/students");
  if (!auth.ok) return auth.response;

  const [students, enrollments, packages] = await Promise.all([
    auth.ctx.prisma.user.findMany({
      where: { role: "student" },
      orderBy: { createdAt: "desc" },
    }),
    auth.ctx.prisma.enrollment.findMany({ orderBy: { createdAt: "desc" } }),
    auth.ctx.prisma.package.findMany({
      select: { id: true, name: true, validityDays: true },
    }),
  ]);

  return jsonSuccess(c, { students, enrollments, packages });
});

adminRoutes.post("/students", async (c) => {
  const auth = await requireApiAdmin(c, "/api/admin/students");
  if (!auth.ok) return auth.response;

  const parsed = z
    .object({
      userId: z.string().uuid(),
      packageId: z.string().uuid(),
      validityDays: z.number().int().positive().nullable().optional(),
      notes: z.string().max(500).optional(),
    })
    .safeParse(await c.req.json().catch(() => null));

  if (!parsed.success) {
    return jsonError(c, "VALIDATION_ERROR", "Invalid grant payload.", 400);
  }

  const expiresAt = parsed.data.validityDays
    ? new Date(Date.now() + parsed.data.validityDays * 86400 * 1000)
    : null;

  const enr = await auth.ctx.prisma.enrollment.create({
    data: {
      userId: parsed.data.userId,
      packageId: parsed.data.packageId,
      status: "active",
      expiresAt,
      grantedBy: auth.ctx.user.id,
      notes: parsed.data.notes ?? "Manual admin grant",
    },
  });

  await recordAdminActivity(auth.ctx.prisma, {
    actorId: auth.ctx.user.id,
    action: "MANUAL_GRANT_ENROLLMENT",
    entityType: "enrollments",
    entityId: enr.id,
  });

  return jsonSuccess(c, enr, { status: 201 });
});

adminRoutes.patch("/students", async (c) => {
  const auth = await requireApiAdmin(c, "/api/admin/students");
  if (!auth.ok) return auth.response;

  const parsed = z
    .object({
      enrollmentId: z.string().uuid(),
      status: z.enum(["active", "expired", "revoked"]),
    })
    .safeParse(await c.req.json().catch(() => null));

  if (!parsed.success) {
    return jsonError(c, "VALIDATION_ERROR", "Invalid update payload.", 400);
  }

  const updated = await auth.ctx.prisma.enrollment.update({
    where: { id: parsed.data.enrollmentId },
    data: { status: parsed.data.status },
  });

  await recordAdminActivity(auth.ctx.prisma, {
    actorId: auth.ctx.user.id,
    action: "UPDATE_ENROLLMENT",
    entityType: "enrollments",
    entityId: updated.id,
    diffJson: { status: parsed.data.status },
  });

  return jsonSuccess(c, updated);
});

// 7. Payments & Refunds
adminRoutes.get("/payments", async (c) => {
  const auth = await requireApiAdmin(c, "/api/admin/payments");
  if (!auth.ok) return auth.response;

  const [payments, webhookEvents] = await Promise.all([
    auth.ctx.prisma.payment.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    auth.ctx.prisma.webhookEvent.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
  ]);

  return jsonSuccess(c, { payments, webhookEvents });
});

adminRoutes.post("/payments", async (c) => {
  const auth = await requireApiAdmin(c, "/api/admin/payments");
  if (!auth.ok) return auth.response;

  const parsed = z
    .object({ paymentId: z.string().uuid() })
    .safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return jsonError(c, "VALIDATION_ERROR", "paymentId required.", 400);
  }

  const payment = await auth.ctx.prisma.payment.findUnique({
    where: { id: parsed.data.paymentId },
  });
  if (!payment) {
    return jsonError(c, "NOT_FOUND", "Payment not found.", 404);
  }

  if (
    payment.razorpayPaymentId &&
    c.env.RAZORPAY_KEY_ID &&
    c.env.RAZORPAY_KEY_SECRET
  ) {
    await refundRazorpayPayment({
      keyId: c.env.RAZORPAY_KEY_ID,
      keySecret: c.env.RAZORPAY_KEY_SECRET,
      paymentId: payment.razorpayPaymentId,
      amountPaise: payment.amountPaise,
    });
  }

  await auth.ctx.prisma.$transaction([
    auth.ctx.prisma.payment.update({
      where: { id: payment.id },
      data: { status: "refunded", refundedAt: new Date() },
    }),
    auth.ctx.prisma.enrollment.updateMany({
      where: { paymentId: payment.id, status: "active" },
      data: { status: "revoked" },
    }),
  ]);

  await recordAdminActivity(auth.ctx.prisma, {
    actorId: auth.ctx.user.id,
    action: "ADMIN_REFUND_AND_REVOKE",
    entityType: "payments",
    entityId: payment.id,
  });

  return jsonSuccess(c, { refunded: true, paymentId: payment.id });
});

// 8. RBAC Users & Audit Logs
adminRoutes.get("/users", async (c) => {
  const auth = await requireApiAdmin(c, "/api/admin/users");
  if (!auth.ok) return auth.response;

  const [users, activityLogs] = await Promise.all([
    auth.ctx.prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    auth.ctx.prisma.activityLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
  ]);

  return jsonSuccess(c, { users, activityLogs });
});

adminRoutes.patch("/users", async (c) => {
  const auth = await requireApiAdmin(c, "/api/admin/users");
  if (!auth.ok) return auth.response;

  if (auth.ctx.user.role !== "super_admin") {
    return jsonError(
      c,
      "SUPER_ADMIN_REQUIRED",
      "Only a Super Admin can modify user RBAC roles.",
      403,
    );
  }

  const parsed = z
    .object({
      userId: z.string().uuid(),
      role: z.enum(["student", "admin", "super_admin"]),
      status: z.enum(["active", "suspended"]).optional(),
    })
    .safeParse(await c.req.json().catch(() => null));

  if (!parsed.success) {
    return jsonError(c, "VALIDATION_ERROR", "Invalid role update.", 400);
  }

  const updated = await auth.ctx.prisma.user.update({
    where: { id: parsed.data.userId },
    data: {
      role: parsed.data.role,
      ...(parsed.data.status ? { status: parsed.data.status } : {}),
    },
  });

  await recordAdminActivity(auth.ctx.prisma, {
    actorId: auth.ctx.user.id,
    action: "UPDATE_USER_RBAC_ROLE",
    entityType: "users",
    entityId: updated.id,
    diffJson: { role: parsed.data.role },
  });

  return jsonSuccess(c, updated);
});
