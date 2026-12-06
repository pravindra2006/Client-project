import { Hono } from "hono";
import {
  studioCategoryUpsertSchema,
  studioDraftSaveSchema,
  studioLeadNoteSchema,
  studioLeadStagePatchSchema,
  studioQuotationCreateSchema,
  toSlug,
  type WhatsappTemplateItem,
} from "@devashish/shared";
import { z } from "zod";
import {
  bulkImportVendorsCsv,
  createLeadQuotation,
  ensureConsultancyPageInitialized,
  getConversionAnalytics,
  getWhatsappTemplates,
  listCategoriesWithVendorCounts,
  listConsultancyLeads,
  migrateLegacySupplierCategories,
  publishConsultancyDraft,
  requireStudioPermission,
  rollbackToRevision,
  saveConsultancyDraft,
  saveWhatsappTemplates,
  updateLeadPipelineStage,
} from "../../../domains";
import type { WorkerBindings } from "../../../env";
import type { Prisma } from "../../../generated/prisma/client";
import {
  getClientIp,
  invalidateConsultancyBootstrapCache,
  jsonError,
  jsonSuccess,
  recordAdminActivity,
} from "../../../lib/http";

export const adminStudioRoutes = new Hono<{ Bindings: WorkerBindings }>();

// ----------------------------------------------------------------------------
// Catalog & Service Categories
// ----------------------------------------------------------------------------

adminStudioRoutes.get("/categories", async (c) => {
  const auth = await requireStudioPermission(
    c,
    "catalog:write",
    "/api/admin/studio/categories",
  );
  if (!auth.ok) return auth.response;

  const categories = await listCategoriesWithVendorCounts(auth.ctx.prisma, {
    includeHidden: true,
  });
  return jsonSuccess(c, { categories });
});

adminStudioRoutes.post("/categories", async (c) => {
  const auth = await requireStudioPermission(
    c,
    "catalog:write",
    "/api/admin/studio/categories",
  );
  if (!auth.ok) return auth.response;

  const parsed = studioCategoryUpsertSchema.safeParse(
    await c.req.json().catch(() => null),
  );
  if (!parsed.success) {
    return jsonError(
      c,
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Invalid category data.",
      400,
    );
  }

  const p = parsed.data;
  const slug = toSlug(p.shortTag || p.name) || `cat-${Date.now()}`;
  const data = {
    name: p.name,
    shortTag: p.shortTag ?? null,
    description: p.description,
    icon: p.icon,
    badge: p.badge ?? null,
    priceLabel: p.priceLabel ?? null,
    turnaround: p.turnaround ?? null,
    highlightsJson: p.highlightsJson as unknown as Prisma.InputJsonValue,
    addToFormChecklist: p.addToFormChecklist,
    sortOrder: p.sortOrder,
    isVisible: p.isVisible,
    isActive: p.isActive,
  };

  const saved = p.id
    ? await auth.ctx.prisma.serviceCategory.update({
        where: { id: p.id },
        data,
      })
    : await auth.ctx.prisma.serviceCategory.upsert({
        where: { slug },
        update: data,
        create: { slug, ...data },
      });

  await invalidateConsultancyBootstrapCache();
  await recordAdminActivity(auth.ctx.prisma, {
    actorId: auth.ctx.user.id,
    action: p.id ? "UPDATE_SERVICE_CATEGORY" : "CREATE_SERVICE_CATEGORY",
    entityType: "service_categories",
    entityId: saved.id,
    ipAddress: getClientIp(c),
  });

  return jsonSuccess(c, { category: saved }, { status: p.id ? 200 : 201 });
});

adminStudioRoutes.patch("/categories/:id", async (c) => {
  const auth = await requireStudioPermission(
    c,
    "catalog:write",
    "/api/admin/studio/categories/:id",
  );
  if (!auth.ok) return auth.response;

  const id = c.req.param("id");
  const parsed = studioCategoryUpsertSchema
    .partial()
    .safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return jsonError(
      c,
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Invalid category update.",
      400,
    );
  }

  const p = parsed.data;
  const updated = await auth.ctx.prisma.serviceCategory.update({
    where: { id },
    data: {
      ...(p.name !== undefined ? { name: p.name } : {}),
      ...(p.shortTag !== undefined ? { shortTag: p.shortTag } : {}),
      ...(p.description !== undefined ? { description: p.description } : {}),
      ...(p.icon !== undefined ? { icon: p.icon } : {}),
      ...(p.badge !== undefined ? { badge: p.badge } : {}),
      ...(p.priceLabel !== undefined ? { priceLabel: p.priceLabel } : {}),
      ...(p.turnaround !== undefined ? { turnaround: p.turnaround } : {}),
      ...(p.highlightsJson !== undefined
        ? {
            highlightsJson:
              p.highlightsJson as unknown as Prisma.InputJsonValue,
          }
        : {}),
      ...(p.addToFormChecklist !== undefined
        ? { addToFormChecklist: p.addToFormChecklist }
        : {}),
      ...(p.sortOrder !== undefined ? { sortOrder: p.sortOrder } : {}),
      ...(p.isVisible !== undefined ? { isVisible: p.isVisible } : {}),
      ...(p.isActive !== undefined ? { isActive: p.isActive } : {}),
    },
  });

  await invalidateConsultancyBootstrapCache();
  await recordAdminActivity(auth.ctx.prisma, {
    actorId: auth.ctx.user.id,
    action: "PATCH_SERVICE_CATEGORY",
    entityType: "service_categories",
    entityId: id,
    ipAddress: getClientIp(c),
  });

  return jsonSuccess(c, { category: updated });
});

adminStudioRoutes.delete("/categories/:id", async (c) => {
  const auth = await requireStudioPermission(
    c,
    "catalog:write",
    "/api/admin/studio/categories/:id",
  );
  if (!auth.ok) return auth.response;

  const id = c.req.param("id");
  const reassignToId = c.req.query("reassignToId")?.trim();

  if (reassignToId && reassignToId !== id) {
    const targetCat = await auth.ctx.prisma.serviceCategory.findUnique({
      where: { id: reassignToId },
    });
    if (!targetCat) {
      return jsonError(
        c,
        "TARGET_CATEGORY_NOT_FOUND",
        "Target category for reassignment not found.",
        404,
      );
    }

    const rels = await auth.ctx.prisma.vendorCategoryRelation.findMany({
      where: { categoryId: id },
    });
    for (const rel of rels) {
      await auth.ctx.prisma.vendorCategoryRelation.upsert({
        where: {
          vendorId_categoryId: {
            vendorId: rel.vendorId,
            categoryId: reassignToId,
          },
        },
        update: {},
        create: {
          vendorId: rel.vendorId,
          categoryId: reassignToId,
          isPrimary: rel.isPrimary,
        },
      });
      await auth.ctx.prisma.supplierResource.update({
        where: { id: rel.vendorId },
        data: { category: targetCat.name },
      });
    }
  }

  await auth.ctx.prisma.serviceCategory.delete({ where: { id } });
  await invalidateConsultancyBootstrapCache();
  await recordAdminActivity(auth.ctx.prisma, {
    actorId: auth.ctx.user.id,
    action: "DELETE_SERVICE_CATEGORY",
    entityType: "service_categories",
    entityId: id,
    diffJson: { reassignToId: reassignToId ?? null },
    ipAddress: getClientIp(c),
  });

  return jsonSuccess(c, { deleted: true, id });
});

adminStudioRoutes.post("/categories/migrate", async (c) => {
  const auth = await requireStudioPermission(
    c,
    "catalog:write",
    "/api/admin/studio/categories/migrate",
  );
  if (!auth.ok) return auth.response;

  const report = await migrateLegacySupplierCategories(auth.ctx.prisma);
  await invalidateConsultancyBootstrapCache();
  return jsonSuccess(c, { report });
});

// ----------------------------------------------------------------------------
// Draft / Published Page & Form Studio
// ----------------------------------------------------------------------------

adminStudioRoutes.get("/blocks", async (c) => {
  const auth = await requireStudioPermission(
    c,
    "cms:write",
    "/api/admin/studio/blocks",
  );
  if (!auth.ok) return auth.response;

  const page = await ensureConsultancyPageInitialized(auth.ctx.prisma);
  return jsonSuccess(c, { page });
});

adminStudioRoutes.patch("/blocks", async (c) => {
  const auth = await requireStudioPermission(
    c,
    "cms:write",
    "/api/admin/studio/blocks",
  );
  if (!auth.ok) return auth.response;

  const parsed = studioDraftSaveSchema.safeParse(
    await c.req.json().catch(() => null),
  );
  if (!parsed.success) {
    return jsonError(
      c,
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Invalid draft payload.",
      400,
    );
  }

  const res = await saveConsultancyDraft(
    auth.ctx.prisma,
    parsed.data,
    auth.ctx.user.id,
  );
  if (!res.ok) {
    return jsonError(
      c,
      res.code,
      res.message,
      res.code === "VERSION_CONFLICT" ? 409 : 400,
    );
  }

  await recordAdminActivity(auth.ctx.prisma, {
    actorId: auth.ctx.user.id,
    action: "SAVE_CONSULTANCY_DRAFT",
    entityType: "consultancy_pages",
    entityId: res.page.id,
    diffJson: { draftVersion: res.page.draftVersion },
    ipAddress: getClientIp(c),
  });

  return jsonSuccess(c, { page: res.page });
});

adminStudioRoutes.post("/blocks/reorder", async (c) => {
  const auth = await requireStudioPermission(
    c,
    "cms:write",
    "/api/admin/studio/blocks/reorder",
  );
  if (!auth.ok) return auth.response;

  const body = (await c.req.json().catch(() => null)) as {
    orderedIds?: string[];
    expectedDraftVersion?: number;
  } | null;

  if (!body?.orderedIds || !Array.isArray(body.orderedIds)) {
    return jsonError(c, "VALIDATION_ERROR", "orderedIds array required.", 400);
  }

  const current = await ensureConsultancyPageInitialized(auth.ctx.prisma);
  const blockMap = new Map(current.draftBlocksJson.map((b) => [b.id, b]));
  const reordered = body.orderedIds
    .map((id, idx) => {
      const b = blockMap.get(id);
      return b ? { ...b, sortOrder: idx + 1 } : null;
    })
    .filter((b): b is NonNullable<typeof b> => Boolean(b));

  const res = await saveConsultancyDraft(
    auth.ctx.prisma,
    {
      expectedDraftVersion: body.expectedDraftVersion,
      blocksJson: reordered,
    },
    auth.ctx.user.id,
  );

  if (!res.ok) {
    return jsonError(
      c,
      res.code,
      res.message,
      res.code === "VERSION_CONFLICT" ? 409 : 400,
    );
  }

  return jsonSuccess(c, { page: res.page });
});

adminStudioRoutes.post("/blocks/publish", async (c) => {
  const auth = await requireStudioPermission(
    c,
    "cms:publish",
    "/api/admin/studio/blocks/publish",
  );
  if (!auth.ok) return auth.response;

  const body = (await c.req.json().catch(() => ({}))) as {
    changelog?: string;
  };

  const result = await publishConsultancyDraft(
    auth.ctx.prisma,
    auth.ctx.user.id,
    body.changelog,
  );

  await invalidateConsultancyBootstrapCache();
  await recordAdminActivity(auth.ctx.prisma, {
    actorId: auth.ctx.user.id,
    action: "PUBLISH_CONSULTANCY_REVISION",
    entityType: "page_revisions",
    entityId: result.revision.id,
    diffJson: { version: result.revision.version },
    ipAddress: getClientIp(c),
  });

  return jsonSuccess(c, result);
});

adminStudioRoutes.post("/blocks/rollback", async (c) => {
  const auth = await requireStudioPermission(
    c,
    "cms:publish",
    "/api/admin/studio/blocks/rollback",
  );
  if (!auth.ok) return auth.response;

  const body = (await c.req.json().catch(() => null)) as {
    revisionId?: string;
  } | null;
  if (!body?.revisionId) {
    return jsonError(c, "VALIDATION_ERROR", "revisionId is required.", 400);
  }

  const page = await rollbackToRevision(
    auth.ctx.prisma,
    body.revisionId,
    auth.ctx.user.id,
  );
  if (!page) {
    return jsonError(c, "REVISION_NOT_FOUND", "Revision not found.", 404);
  }

  await invalidateConsultancyBootstrapCache();
  await recordAdminActivity(auth.ctx.prisma, {
    actorId: auth.ctx.user.id,
    action: "ROLLBACK_CONSULTANCY_REVISION",
    entityType: "page_revisions",
    entityId: body.revisionId,
    ipAddress: getClientIp(c),
  });

  return jsonSuccess(c, { page });
});

// ----------------------------------------------------------------------------
// Leads & CRM + WhatsApp Templates
// ----------------------------------------------------------------------------

adminStudioRoutes.get("/leads", async (c) => {
  const auth = await requireStudioPermission(
    c,
    "leads:read",
    "/api/admin/studio/leads",
  );
  if (!auth.ok) return auth.response;

  const leads = await listConsultancyLeads(auth.ctx.prisma, {
    status: c.req.query("status")?.trim() || undefined,
    city: c.req.query("city")?.trim() || undefined,
    q: c.req.query("q")?.trim() || undefined,
  });

  return jsonSuccess(c, { leads });
});

adminStudioRoutes.get("/leads/:id", async (c) => {
  const auth = await requireStudioPermission(
    c,
    "leads:read",
    "/api/admin/studio/leads/:id",
  );
  if (!auth.ok) return auth.response;

  const leads = await listConsultancyLeads(auth.ctx.prisma, { limit: 200 });
  const lead = leads.find((l) => l.id === c.req.param("id"));
  if (!lead) {
    return jsonError(c, "LEAD_NOT_FOUND", "Consultancy lead not found.", 404);
  }
  return jsonSuccess(c, { lead });
});

adminStudioRoutes.patch("/leads/:id/stage", async (c) => {
  const auth = await requireStudioPermission(
    c,
    "leads:write",
    "/api/admin/studio/leads/:id/stage",
  );
  if (!auth.ok) return auth.response;

  const parsed = studioLeadStagePatchSchema.safeParse(
    await c.req.json().catch(() => null),
  );
  if (!parsed.success) {
    return jsonError(
      c,
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Invalid stage update.",
      400,
    );
  }

  const lead = await updateLeadPipelineStage(
    auth.ctx.prisma,
    c.req.param("id"),
    parsed.data.status,
    auth.ctx.user.id,
    parsed.data.note,
  );
  if (!lead) {
    return jsonError(c, "LEAD_NOT_FOUND", "Consultancy lead not found.", 404);
  }

  await recordAdminActivity(auth.ctx.prisma, {
    actorId: auth.ctx.user.id,
    action: "UPDATE_CONSULTANCY_LEAD_STAGE",
    entityType: "consultancy_leads",
    entityId: lead.id,
    diffJson: { status: parsed.data.status },
    ipAddress: getClientIp(c),
  });

  return jsonSuccess(c, { lead });
});

adminStudioRoutes.post("/leads/:id/notes", async (c) => {
  const auth = await requireStudioPermission(
    c,
    "leads:write",
    "/api/admin/studio/leads/:id/notes",
  );
  if (!auth.ok) return auth.response;

  const parsed = studioLeadNoteSchema.safeParse(
    await c.req.json().catch(() => null),
  );
  if (!parsed.success) {
    return jsonError(c, "VALIDATION_ERROR", "Invalid note payload.", 400);
  }

  const leadId = c.req.param("id");
  const updated = await auth.ctx.prisma.consultancyLead.update({
    where: { id: leadId },
    data: { internalNotes: parsed.data.internalNotes },
  });

  await recordAdminActivity(auth.ctx.prisma, {
    actorId: auth.ctx.user.id,
    action: "UPDATE_CONSULTANCY_LEAD_NOTES",
    entityType: "consultancy_leads",
    entityId: leadId,
    ipAddress: getClientIp(c),
  });

  return jsonSuccess(c, { lead: updated });
});

adminStudioRoutes.post("/leads/:id/quotations", async (c) => {
  const auth = await requireStudioPermission(
    c,
    "leads:write",
    "/api/admin/studio/leads/:id/quotations",
  );
  if (!auth.ok) return auth.response;

  const parsed = studioQuotationCreateSchema.safeParse(
    await c.req.json().catch(() => null),
  );
  if (!parsed.success) {
    return jsonError(
      c,
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Invalid quotation payload.",
      400,
    );
  }

  const quotation = await createLeadQuotation(
    auth.ctx.prisma,
    c.req.param("id"),
    parsed.data,
    auth.ctx.user.id,
  );
  if (!quotation) {
    return jsonError(c, "LEAD_NOT_FOUND", "Consultancy lead not found.", 404);
  }

  await recordAdminActivity(auth.ctx.prisma, {
    actorId: auth.ctx.user.id,
    action: "CREATE_LEAD_QUOTATION",
    entityType: "quotations",
    entityId: quotation.id,
    ipAddress: getClientIp(c),
  });

  return jsonSuccess(c, { quotation }, { status: 201 });
});

adminStudioRoutes.get("/whatsapp-templates", async (c) => {
  const auth = await requireStudioPermission(
    c,
    "leads:read",
    "/api/admin/studio/whatsapp-templates",
  );
  if (!auth.ok) return auth.response;

  const templates = await getWhatsappTemplates(auth.ctx.prisma);
  return jsonSuccess(c, { templates });
});

adminStudioRoutes.put("/whatsapp-templates", async (c) => {
  const auth = await requireStudioPermission(
    c,
    "leads:write",
    "/api/admin/studio/whatsapp-templates",
  );
  if (!auth.ok) return auth.response;

  const schema = z.object({
    templates: z
      .array(
        z.object({
          id: z.string().min(1),
          key: z.string().min(1),
          label: z.string().min(1).max(120),
          messageTemplate: z.string().min(1).max(2000),
        }),
      )
      .min(1)
      .max(20),
  });

  const parsed = schema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return jsonError(c, "VALIDATION_ERROR", "Invalid template list.", 400);
  }

  const saved = await saveWhatsappTemplates(
    auth.ctx.prisma,
    parsed.data.templates as WhatsappTemplateItem[],
    auth.ctx.user.id,
  );
  return jsonSuccess(c, { templates: saved });
});

// ----------------------------------------------------------------------------
// Vendors CSV Import, Verification & Analytics
// ----------------------------------------------------------------------------

adminStudioRoutes.post("/vendors/import", async (c) => {
  const auth = await requireStudioPermission(
    c,
    "vendors:write",
    "/api/admin/studio/vendors/import",
  );
  if (!auth.ok) return auth.response;

  const body = (await c.req.json().catch(() => null)) as {
    csvText?: string;
  } | null;
  if (!body?.csvText || !body.csvText.trim()) {
    return jsonError(c, "VALIDATION_ERROR", "csvText is required.", 400);
  }

  const report = await bulkImportVendorsCsv(
    auth.ctx.prisma,
    body.csvText,
    auth.ctx.user.id,
  );
  await invalidateConsultancyBootstrapCache();
  await recordAdminActivity(auth.ctx.prisma, {
    actorId: auth.ctx.user.id,
    action: "BULK_IMPORT_VENDORS_CSV",
    entityType: "supplier_resources",
    diffJson: report as unknown as Record<string, unknown>,
    ipAddress: getClientIp(c),
  });

  return jsonSuccess(c, { report });
});

adminStudioRoutes.patch("/vendors/:id/verify", async (c) => {
  const auth = await requireStudioPermission(
    c,
    "vendors:write",
    "/api/admin/studio/vendors/:id/verify",
  );
  if (!auth.ok) return auth.response;

  const body = (await c.req.json().catch(() => null)) as {
    verificationStatus?: "pending" | "verified" | "rejected";
    displayApproved?: boolean;
  } | null;

  const status = body?.verificationStatus ?? "verified";
  const updated = await auth.ctx.prisma.supplierResource.update({
    where: { id: c.req.param("id") },
    data: {
      verificationStatus: status,
      isVerified: status === "verified",
      ...(body?.displayApproved !== undefined
        ? { displayApproved: body.displayApproved }
        : {}),
      verifiedAt: status === "verified" ? new Date() : null,
      verifiedBy: auth.ctx.user.id,
    },
  });

  await invalidateConsultancyBootstrapCache();
  await recordAdminActivity(auth.ctx.prisma, {
    actorId: auth.ctx.user.id,
    action: "VERIFY_VENDOR",
    entityType: "supplier_resources",
    entityId: updated.id,
    diffJson: { verificationStatus: status },
    ipAddress: getClientIp(c),
  });

  return jsonSuccess(c, { vendor: updated });
});

adminStudioRoutes.get("/analytics", async (c) => {
  const auth = await requireStudioPermission(
    c,
    "analytics:read",
    "/api/admin/studio/analytics",
  );
  if (!auth.ok) return auth.response;

  const analytics = await getConversionAnalytics(auth.ctx.prisma);
  return jsonSuccess(c, { analytics });
});
