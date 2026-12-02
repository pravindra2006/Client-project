import { Hono } from "hono";
import type { WorkerBindings } from "../../../env";
import { requireApiAdmin } from "../../../lib/auth";
import { jsonSuccess } from "../../../lib/http";

export const adminStudentsGetRoute = new Hono<{ Bindings: WorkerBindings }>();

adminStudentsGetRoute.get("/students", async (c) => {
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
