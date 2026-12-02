import { Hono } from "hono";
import type { WorkerBindings } from "../../../env";
import { requireEnrolledStudent } from "../../../lib/auth";
import { jsonSuccess } from "../../../lib/http";

export const lmsGetDownloadsRoutes = new Hono<{ Bindings: WorkerBindings }>();

lmsGetDownloadsRoutes.get("/downloads", async (c) => {
  const guard = await requireEnrolledStudent(c);
  if (!guard.ok) return guard.response;

  const resources = await guard.ctx.prisma.lessonResource.findMany({
    where: { moduleId: { in: guard.access.unlockedModuleIds } },
    orderBy: { sortOrder: "asc" },
  });

  return jsonSuccess(c, { resources });
});
