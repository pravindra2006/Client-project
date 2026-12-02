import { Hono } from "hono";
import { enrollmentPatchSchema } from "@devashish/shared";
import type { WorkerBindings } from "../../../env";
import { requireApiAdmin } from "../../../lib/auth";
import {
  getClientIp,
  jsonError,
  jsonSuccess,
  recordAdminActivity,
} from "../../../lib/http";

export const adminStudentsPatchRoute = new Hono<{ Bindings: WorkerBindings }>();

adminStudentsPatchRoute.patch("/students", async (c) => {
  const auth = await requireApiAdmin(c, "/api/admin/students");
  if (!auth.ok) return auth.response;

  const parsed = enrollmentPatchSchema.safeParse(
    await c.req.json().catch(() => null),
  );
  if (!parsed.success) {
    return jsonError(c, "VALIDATION_ERROR", "Invalid update payload.", 400);
  }

  const updated = await auth.ctx.prisma.enrollment.update({
    where: { id: parsed.data.enrollmentId },
    data: { status: parsed.data.status },
  });

  await recordAdminActivity(auth.ctx.prisma, {
    actorId: auth.ctx.user.id,
    action: "UPDATE_ENROLLMENT",
    entityType: "enrollments",
    entityId: updated.id,
    diffJson: { status: parsed.data.status },
    ipAddress: getClientIp(c),
  });

  return jsonSuccess(c, updated);
});
