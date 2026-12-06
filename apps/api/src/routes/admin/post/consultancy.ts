import { Hono } from "hono";
import { consultancyMutationSchema } from "@devashish/shared";
import type { WorkerBindings } from "../../../env";
import type { Prisma } from "../../../generated/prisma/client";
import { requireApiAdmin } from "../../../lib/auth";
import {
  getClientIp,
  invalidateConsultancyBootstrapCache,
  jsonError,
  jsonSuccess,
  recordAdminActivity,
} from "../../../lib/http";

export const adminConsultancyPostRoute = new Hono<{
  Bindings: WorkerBindings;
}>();

adminConsultancyPostRoute.post("/consultancy", async (c) => {
  const auth = await requireApiAdmin(c, "/api/admin/consultancy");
  if (!auth.ok) return auth.response;

  const parsed = consultancyMutationSchema.safeParse(
    await c.req.json().catch(() => null),
  );
  if (!parsed.success) {
    return jsonError(
      c,
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Invalid consultancy payload.",
      400,
    );
  }

  const prisma = auth.ctx.prisma;
  const ipAddress = getClientIp(c);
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
    await invalidateConsultancyBootstrapCache();
    await recordAdminActivity(prisma, {
      actorId: auth.ctx.user.id,
      action: "UPDATE_CONSULTANCY_CONFIG",
      entityType: "site_settings",
      entityId: saved.id,
      ipAddress,
    });
    return jsonSuccess(c, saved);
  }

  if (p.entity === "package") {
    const data = {
      name: p.name,
      slug: p.slug,
      tagline: p.tagline ?? null,
      bundleLabel: p.bundleLabel ?? null,
      priceInr: p.priceInr,
      validityDays: p.validityDays ?? null,
      featuresJson: p.featuresJson as unknown as Prisma.InputJsonValue,
      consultationCredits: p.consultationCredits,
      liveClassQuota: p.liveClassQuota,
      sortOrder: p.sortOrder,
      unlockAllCategories: p.unlockAllCategories,
      includedCategoryIdsJson:
        p.includedCategoryIds as unknown as Prisma.InputJsonValue,
      includeMarketingSocial: p.includeMarketingSocial,
      allowCsvExport: p.allowCsvExport,
      isFeatured: p.isFeatured,
      isActive: p.isActive,
    };
    const pkg = p.id
      ? await prisma.package.update({ where: { id: p.id }, data })
      : await prisma.package.upsert({
          where: { slug: p.slug },
          update: data,
          create: data,
        });

    await prisma.$transaction([
      prisma.packageModule.deleteMany({ where: { packageId: pkg.id } }),
      ...(p.moduleIds.length > 0
        ? [
            prisma.packageModule.createMany({
              data: p.moduleIds.map((moduleId) => ({
                packageId: pkg.id,
                moduleId,
              })),
            }),
          ]
        : []),
    ]);
    await invalidateConsultancyBootstrapCache();
    await recordAdminActivity(prisma, {
      actorId: auth.ctx.user.id,
      action: p.id ? "UPDATE_PACKAGE" : "UPSERT_PACKAGE",
      entityType: "packages",
      entityId: pkg.id,
      ipAddress,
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
    await recordAdminActivity(prisma, {
      actorId: auth.ctx.user.id,
      action: p.id ? "UPDATE_MODULE" : "UPSERT_MODULE",
      entityType: "modules",
      entityId: mod.id,
      ipAddress,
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
    await recordAdminActivity(prisma, {
      actorId: auth.ctx.user.id,
      action: p.id ? "UPDATE_LESSON" : "CREATE_LESSON",
      entityType: "lessons",
      entityId: lesson.id,
      ipAddress,
    });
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
    await recordAdminActivity(prisma, {
      actorId: auth.ctx.user.id,
      action: "CREATE_LESSON_RESOURCE",
      entityType: "lesson_resources",
      entityId: res.id,
      ipAddress,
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
      email: p.email || null,
      instagramHandle: p.instagramHandle ?? null,
      youtubeHandle: p.youtubeHandle ?? null,
      websiteUrl: p.websiteUrl || null,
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
      ipAddress,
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
    await recordAdminActivity(prisma, {
      actorId: auth.ctx.user.id,
      action: p.id ? "UPDATE_LIVE_CLASS" : "CREATE_LIVE_CLASS",
      entityType: "live_classes",
      entityId: cls.id,
      ipAddress,
    });
    return jsonSuccess(c, cls, { status: 201 });
  }

  const booking = await prisma.consultationBooking.update({
    where: { id: p.id },
    data: {
      status: p.status,
      ...(p.meetingUrl !== undefined
        ? { meetingUrl: p.meetingUrl || null }
        : {}),
      ...(p.notes !== undefined ? { notes: p.notes } : {}),
    },
  });
  await recordAdminActivity(prisma, {
    actorId: auth.ctx.user.id,
    action: "UPDATE_BOOKING_STATUS",
    entityType: "consultation_bookings",
    entityId: booking.id,
    diffJson: { status: p.status },
    ipAddress,
  });
  return jsonSuccess(c, booking);
});
