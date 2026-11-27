import { Hono } from "hono";
import { z } from "zod";
import type { WorkerBindings } from "../env";
import { requireEnrolledStudent } from "../lib/guards";
import { createSignedR2Token } from "../lib/r2-signed-url";
import { jsonError, jsonSuccess } from "../lib/response";

export const lmsRoutes = new Hono<{ Bindings: WorkerBindings }>();

lmsRoutes.get("/modules", async (c) => {
  const guard = await requireEnrolledStudent(c);
  if (!guard.ok) return guard.response;

  const [modules, lessons, progress] = await Promise.all([
    guard.ctx.prisma.module.findMany({
      where: {
        id: { in: guard.access.unlockedModuleIds },
        isPublished: true,
      },
      orderBy: { sortOrder: "asc" },
    }),
    guard.ctx.prisma.lesson.findMany({
      where: {
        moduleId: { in: guard.access.unlockedModuleIds },
        isPublished: true,
      },
      select: {
        id: true,
        moduleId: true,
        title: true,
        durationMinutes: true,
        sortOrder: true,
      },
      orderBy: { sortOrder: "asc" },
    }),
    guard.ctx.prisma.learningProgress.findMany({
      where: { userId: guard.ctx.user.id, isCompleted: true },
      select: { lessonId: true },
    }),
  ]);

  const completedSet = new Set(progress.map((p) => p.lessonId));

  return jsonSuccess(c, {
    modules: modules.map((m) => ({
      ...m,
      lessons: lessons
        .filter((l) => l.moduleId === m.id)
        .map((l) => ({ ...l, isCompleted: completedSet.has(l.id) })),
    })),
  });
});

lmsRoutes.get("/lessons/:lessonId", async (c) => {
  const lessonId = c.req.param("lessonId");
  const guard = await requireEnrolledStudent(c);
  if (!guard.ok) return guard.response;

  const lesson = await guard.ctx.prisma.lesson.findFirst({
    where: { id: lessonId, isPublished: true },
    include: {
      resources: { orderBy: { sortOrder: "asc" } },
    },
  });

  if (!lesson) {
    return jsonError(c, "LESSON_NOT_FOUND", "Lesson not found.", 404);
  }

  if (!guard.access.unlockedModuleIds.includes(lesson.moduleId)) {
    return jsonError(
      c,
      "MODULE_LOCKED",
      "Your active package does not unlock this lesson.",
      403,
    );
  }

  const progress = await guard.ctx.prisma.learningProgress.findUnique({
    where: {
      userId_lessonId: {
        userId: guard.ctx.user.id,
        lessonId: lesson.id,
      },
    },
  });

  let signedVideoUrl: string | null = null;
  if (lesson.videoPath && c.env.R2_SIGNING_SECRET) {
    const token = await createSignedR2Token({
      key: lesson.videoPath,
      userId: guard.ctx.user.id,
      secret: c.env.R2_SIGNING_SECRET,
      ttlSeconds: 60,
    });
    const apiBase = (c.env.API_URL ?? "").replace(/\/$/, "");
    signedVideoUrl = `${apiBase}/api/storage/private/stream?token=${encodeURIComponent(token)}`;
  }

  return jsonSuccess(c, {
    lesson: {
      ...lesson,
      signedVideoUrl,
      isCompleted: Boolean(progress?.isCompleted),
    },
    watermarkIdentity:
      guard.ctx.user.email || guard.ctx.user.phone || guard.ctx.user.id,
  });
});

lmsRoutes.get("/resources/:id/signed-url", async (c) => {
  const id = c.req.param("id");
  const guard = await requireEnrolledStudent(c);
  if (!guard.ok) return guard.response;

  const resource = await guard.ctx.prisma.lessonResource.findUnique({
    where: { id },
  });

  if (!resource) {
    return jsonError(c, "RESOURCE_NOT_FOUND", "Resource not found.", 404);
  }

  if (!guard.access.unlockedModuleIds.includes(resource.moduleId)) {
    return jsonError(
      c,
      "MODULE_LOCKED",
      "Your active package does not unlock this resource.",
      403,
    );
  }

  const watermarkIdentity =
    guard.ctx.user.email || guard.ctx.user.phone || guard.ctx.user.id;

  if (resource.resourceType === "link" && resource.externalUrl) {
    return jsonSuccess(c, {
      signedUrl: resource.externalUrl,
      expiresInSeconds: null,
      watermarkIdentity,
    });
  }

  if (!resource.storagePath || !c.env.R2_SIGNING_SECRET) {
    return jsonError(
      c,
      "RESOURCE_FILE_MISSING",
      "Private R2 storage object or signing secret is missing.",
      404,
    );
  }

  const token = await createSignedR2Token({
    key: resource.storagePath,
    userId: guard.ctx.user.id,
    secret: c.env.R2_SIGNING_SECRET,
    ttlSeconds: 60,
  });

  const apiBase = (c.env.API_URL ?? "").replace(/\/$/, "");
  return jsonSuccess(c, {
    signedUrl: `${apiBase}/api/storage/private/stream?token=${encodeURIComponent(token)}`,
    expiresInSeconds: 60,
    watermarkIdentity,
  });
});

lmsRoutes.get("/downloads", async (c) => {
  const guard = await requireEnrolledStudent(c);
  if (!guard.ok) return guard.response;

  const resources = await guard.ctx.prisma.lessonResource.findMany({
    where: { moduleId: { in: guard.access.unlockedModuleIds } },
    orderBy: { sortOrder: "asc" },
  });

  return jsonSuccess(c, { resources });
});

lmsRoutes.get("/suppliers", async (c) => {
  const guard = await requireEnrolledStudent(c);
  if (!guard.ok) return guard.response;

  const city = c.req.query("city")?.trim();
  const category = c.req.query("category")?.trim();
  const q = c.req.query("q")?.trim();

  const suppliers = await guard.ctx.prisma.supplierResource.findMany({
    where: {
      isActive: true,
      ...(city ? { city: { equals: city, mode: "insensitive" } } : {}),
      ...(category
        ? { category: { equals: category, mode: "insensitive" } }
        : {}),
      ...(q
        ? {
            OR: [
              { supplierName: { contains: q, mode: "insensitive" } },
              { supplySpecialty: { contains: q, mode: "insensitive" } },
              { instagramHandle: { contains: q, mode: "insensitive" } },
              { city: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    orderBy: [{ city: "asc" }, { category: "asc" }, { supplierName: "asc" }],
  });

  const cities = Array.from(
    new Set(
      suppliers.map((s) => s.city).filter((x): x is string => Boolean(x)),
    ),
  ).sort();
  const categories = Array.from(
    new Set(suppliers.map((s) => s.category)),
  ).sort();

  return jsonSuccess(c, { suppliers, cities, categories });
});

lmsRoutes.get("/classes", async (c) => {
  const guard = await requireEnrolledStudent(c);
  if (!guard.ok) return guard.response;

  const classes = await guard.ctx.prisma.liveClass.findMany({
    where: { packageId: { in: guard.access.unlockedPackageIds } },
    orderBy: { scheduledAt: "asc" },
  });

  return jsonSuccess(c, { classes });
});

lmsRoutes.get("/bookings", async (c) => {
  const guard = await requireEnrolledStudent(c);
  if (!guard.ok) return guard.response;

  const bookings = await guard.ctx.prisma.consultationBooking.findMany({
    where: { userId: guard.ctx.user.id },
    orderBy: { slotAt: "desc" },
  });

  const usedCredits = bookings.filter((b) =>
    ["pending", "confirmed", "completed"].includes(b.status),
  ).length;

  return jsonSuccess(c, {
    bookings,
    remainingCredits: Math.max(
      0,
      guard.access.totalConsultationCredits - usedCredits,
    ),
    defaultEnrollmentId: guard.access.activeEnrollments[0]?.id ?? null,
  });
});

const bookingSchema = z.object({
  enrollmentId: z.string().uuid(),
  slotAt: z.string().datetime(),
  topic: z.string().trim().min(5).max(240),
  notes: z.string().trim().max(1000).optional(),
});

lmsRoutes.post("/bookings", async (c) => {
  const guard = await requireEnrolledStudent(c);
  if (!guard.ok) return guard.response;

  const parsed = bookingSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return jsonError(
      c,
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Invalid booking payload.",
      400,
    );
  }

  const matching = guard.access.activeEnrollments.find(
    (e) => e.id === parsed.data.enrollmentId,
  );
  if (!matching) {
    return jsonError(c, "FORBIDDEN", "Invalid enrollment for booking.", 403);
  }

  const used = await guard.ctx.prisma.consultationBooking.count({
    where: {
      userId: guard.ctx.user.id,
      status: { in: ["pending", "confirmed", "completed"] },
    },
  });

  if (used >= guard.access.totalConsultationCredits) {
    return jsonError(
      c,
      "CREDITS_EXHAUSTED",
      "All 1-on-1 consultation credits have been used.",
      403,
    );
  }

  const booking = await guard.ctx.prisma.consultationBooking.create({
    data: {
      userId: guard.ctx.user.id,
      enrollmentId: matching.id,
      slotAt: new Date(parsed.data.slotAt),
      topic: parsed.data.topic,
      notes: parsed.data.notes || null,
      status: "pending",
    },
  });

  return jsonSuccess(c, booking, { status: 201 });
});

const progressSchema = z.object({
  lessonId: z.string().uuid(),
  isCompleted: z.boolean(),
});

lmsRoutes.post("/progress", async (c) => {
  const guard = await requireEnrolledStudent(c);
  if (!guard.ok) return guard.response;

  const parsed = progressSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return jsonError(c, "VALIDATION_ERROR", "Invalid progress payload.", 400);
  }

  const lesson = await guard.ctx.prisma.lesson.findUnique({
    where: { id: parsed.data.lessonId },
  });

  if (!lesson || !guard.access.unlockedModuleIds.includes(lesson.moduleId)) {
    return jsonError(c, "FORBIDDEN", "Lesson module is locked.", 403);
  }

  const saved = await guard.ctx.prisma.learningProgress.upsert({
    where: {
      userId_lessonId: {
        userId: guard.ctx.user.id,
        lessonId: lesson.id,
      },
    },
    update: {
      isCompleted: parsed.data.isCompleted,
      completedAt: parsed.data.isCompleted ? new Date() : null,
    },
    create: {
      userId: guard.ctx.user.id,
      lessonId: lesson.id,
      isCompleted: parsed.data.isCompleted,
      completedAt: parsed.data.isCompleted ? new Date() : null,
    },
  });

  return jsonSuccess(c, saved);
});
