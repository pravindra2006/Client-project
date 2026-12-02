import { Hono } from "hono";
import type { WorkerBindings } from "../../../env";
import { requireEnrolledStudent } from "../../../lib/auth";
import { jsonSuccess } from "../../../lib/http";

export const lmsGetClassesRoutes = new Hono<{ Bindings: WorkerBindings }>();

lmsGetClassesRoutes.get("/classes", async (c) => {
  const guard = await requireEnrolledStudent(c);
  if (!guard.ok) return guard.response;

  const classes = await guard.ctx.prisma.liveClass.findMany({
    where: { packageId: { in: guard.access.unlockedPackageIds } },
    orderBy: { scheduledAt: "asc" },
  });

  return jsonSuccess(c, { classes });
});
