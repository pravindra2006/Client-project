import { Hono } from "hono";
import { userPatchSchema } from "@devashish/shared";
import type { WorkerBindings } from "../../../env";
import { requireApiAdmin } from "../../../lib/auth";
import {
  getClientIp,
  jsonError,
  jsonSuccess,
  recordAdminActivity,
} from "../../../lib/http";

export const adminUsersPatchRoute = new Hono<{ Bindings: WorkerBindings }>();

adminUsersPatchRoute.patch("/users", async (c) => {
  const auth = await requireApiAdmin(c, "/api/admin/users");
  if (!auth.ok) return auth.response;

  if (auth.ctx.user.role !== "super_admin") {
    return jsonError(
      c,
      "SUPER_ADMIN_REQUIRED",
      "Only a Super Admin can modify user RBAC roles.",
      403,
    );
  }

  const parsed = userPatchSchema.safeParse(
    await c.req.json().catch(() => null),
  );
  if (!parsed.success) {
    return jsonError(c, "VALIDATION_ERROR", "Invalid role update.", 400);
  }

  if (
    parsed.data.userId === auth.ctx.user.id &&
    (parsed.data.role !== "super_admin" || parsed.data.status === "suspended")
  ) {
    return jsonError(
      c,
      "SELF_LOCKOUT_PREVENTED",
      "You cannot demote or suspend your own Super Admin account.",
      400,
    );
  }

  const updated = await auth.ctx.prisma.user.update({
    where: { id: parsed.data.userId },
    data: {
      role: parsed.data.role,
      ...(parsed.data.status ? { status: parsed.data.status } : {}),
    },
  });

  await recordAdminActivity(auth.ctx.prisma, {
    actorId: auth.ctx.user.id,
    action: "UPDATE_USER_RBAC_ROLE",
    entityType: "users",
    entityId: updated.id,
    diffJson: {
      role: parsed.data.role,
      ...(parsed.data.status ? { status: parsed.data.status } : {}),
    },
    ipAddress: getClientIp(c),
  });

  return jsonSuccess(c, updated);
});
