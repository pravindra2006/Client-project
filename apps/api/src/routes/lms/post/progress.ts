import { Hono } from "hono";
import { z } from "zod";
import type { WorkerBindings } from "../../../env";
import { requireEnrolledStudent } from "../../../lib/auth";
import { jsonError, jsonSuccess } from "../../../lib/http";

const progressSchema = z.object({
  lessonId: z.string().uuid(),
  isCompleted: z.boolean(),
});

export const lmsPostProgressRoutes = new Hono<{ Bindings: WorkerBindings }>();

lmsPostProgressRoutes.post("/progress", async (c) => {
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
