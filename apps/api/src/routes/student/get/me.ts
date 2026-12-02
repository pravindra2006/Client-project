import { Hono } from "hono";
import type { WorkerBindings } from "../../../env";
import { getActiveEnrollmentAccess, requireApiAuth } from "../../../lib/auth";
import { jsonSuccess } from "../../../lib/http";

export const studentGetMeRoutes = new Hono<{ Bindings: WorkerBindings }>();

studentGetMeRoutes.get("/me", async (c) => {
  const auth = await requireApiAuth(c);
  if (!auth.ok) return auth.response;

  const access = await getActiveEnrollmentAccess(
    auth.ctx.prisma,
    auth.ctx.user.id,
  );

  let totalLessons = 0;
  let completedLessonsCount = 0;

  if (access.unlocked && access.unlockedModuleIds.length > 0) {
    [totalLessons, completedLessonsCount] = await Promise.all([
      auth.ctx.prisma.lesson.count({
        where: {
          moduleId: { in: access.unlockedModuleIds },
          isPublished: true,
        },
      }),
      auth.ctx.prisma.learningProgress.count({
        where: { userId: auth.ctx.user.id, isCompleted: true },
      }),
    ]);
  }

  const payments = await auth.ctx.prisma.payment.findMany({
    where: { userId: auth.ctx.user.id },
    orderBy: { createdAt: "desc" },
  });

  return jsonSuccess(c, {
    user: {
      id: auth.ctx.user.id,
      email: auth.ctx.user.email,
      name: auth.ctx.user.name,
      phone: auth.ctx.user.phone,
      companyName: auth.ctx.user.companyName,
      role: auth.ctx.user.role,
      status: auth.ctx.user.status,
    },
    unlocked: access.unlocked,
    activeEnrollments: access.activeEnrollments,
    unlockedModuleCount: access.unlockedModuleIds.length,
    totalConsultationCredits: access.totalConsultationCredits,
    earliestExpiry: access.earliestExpiry,
    totalLessons,
    completedLessonsCount,
    payments,
  });
});
