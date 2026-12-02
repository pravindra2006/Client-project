import { Hono } from "hono";
import type { WorkerBindings } from "../../../env";
import { requireApiAdmin } from "../../../lib/auth";
import { jsonSuccess } from "../../../lib/http";

export const adminUsersGetRoute = new Hono<{ Bindings: WorkerBindings }>();

adminUsersGetRoute.get("/users", async (c) => {
  const auth = await requireApiAdmin(c, "/api/admin/users");
  if (!auth.ok) return auth.response;

  const [users, activityLogs] = await Promise.all([
    auth.ctx.prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    auth.ctx.prisma.activityLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
  ]);

  return jsonSuccess(c, { users, activityLogs });
});
