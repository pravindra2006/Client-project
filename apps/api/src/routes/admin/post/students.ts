import { Hono } from "hono";
import { studentGrantSchema } from "@devashish/shared";
import type { WorkerBindings } from "../../../env";
import { requireApiAdmin } from "../../../lib/auth";
import {
  getClientIp,
  jsonError,
  jsonSuccess,
  recordAdminActivity,
} from "../../../lib/http";

export const adminStudentsPostRoute = new Hono<{ Bindings: WorkerBindings }>();

adminStudentsPostRoute.post("/students", async (c) => {
  const auth = await requireApiAdmin(c, "/api/admin/students");
  if (!auth.ok) return auth.response;

  const parsed = studentGrantSchema.safeParse(
    await c.req.json().catch(() => null),
  );
  if (!parsed.success) {
    return jsonError(c, "VALIDATION_ERROR", "Invalid grant payload.", 400);
  }

  const expiresAt = parsed.data.validityDays
    ? new Date(Date.now() + parsed.data.validityDays * 86400 * 1000)
    : null;

  const enr = await auth.ctx.prisma.enrollment.create({
    data: {
      userId: parsed.data.userId,
      packageId: parsed.data.packageId,
      status: "active",
      expiresAt,
      grantedBy: auth.ctx.user.id,
      notes: parsed.data.notes ?? "Manual admin grant",
    },
  });

  await recordAdminActivity(auth.ctx.prisma, {
    actorId: auth.ctx.user.id,
    action: "MANUAL_GRANT_ENROLLMENT",
    entityType: "enrollments",
    entityId: enr.id,
    ipAddress: getClientIp(c),
  });

  return jsonSuccess(c, enr, { status: 201 });
});
