import { Hono } from "hono";
import type { WorkerBindings } from "../../../env";
import { requireEnrolledStudent } from "../../../lib/auth";
import { jsonSuccess } from "../../../lib/http";

export const lmsGetModulesRoutes = new Hono<{ Bindings: WorkerBindings }>();

lmsGetModulesRoutes.get("/modules", async (c) => {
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
