import { Hono } from "hono";
import type { WorkerBindings } from "../../../env";
import { requireEnrolledStudent } from "../../../lib/auth";
import { jsonError, jsonSuccess } from "../../../lib/http";
import { createPrivateStreamUrl, getWatermarkIdentity } from "../helpers";

export const lmsGetLessonRoutes = new Hono<{ Bindings: WorkerBindings }>();

lmsGetLessonRoutes.get("/lessons/:lessonId", async (c) => {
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

  const [progress, signedVideoUrl] = await Promise.all([
    guard.ctx.prisma.learningProgress.findUnique({
      where: {
        userId_lessonId: {
          userId: guard.ctx.user.id,
          lessonId: lesson.id,
        },
      },
    }),
    lesson.videoPath
      ? createPrivateStreamUrl(c, lesson.videoPath, guard.ctx.user.id)
      : Promise.resolve(null),
  ]);

  return jsonSuccess(c, {
    lesson: {
      ...lesson,
      signedVideoUrl,
      isCompleted: Boolean(progress?.isCompleted),
    },
    watermarkIdentity: getWatermarkIdentity(guard.ctx.user),
  });
});
