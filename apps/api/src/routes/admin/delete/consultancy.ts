import { Hono } from "hono";
import type { WorkerBindings } from "../../../env";
import { requireApiAdmin } from "../../../lib/auth";
import {
  getClientIp,
  isValidUuid,
  jsonError,
  jsonSuccess,
  recordAdminActivity,
} from "../../../lib/http";

export const adminConsultancyDeleteRoute = new Hono<{
  Bindings: WorkerBindings;
}>();

adminConsultancyDeleteRoute.delete("/consultancy", async (c) => {
  const auth = await requireApiAdmin(c, "/api/admin/consultancy");
  if (!auth.ok) return auth.response;

  const entity = c.req.query("entity");
  const id = c.req.query("id");
  if (!isValidUuid(id)) {
    return jsonError(
      c,
      "VALIDATION_ERROR",
      "Please select a valid item to remove.",
      400,
    );
  }

  const prisma = auth.ctx.prisma;
  if (entity === "package") {
    await prisma.package.delete({ where: { id } });
  } else if (entity === "supplier") {
    await prisma.supplierResource.delete({ where: { id } });
  } else if (entity === "module") {
    await prisma.module.delete({ where: { id } });
  } else if (entity === "lesson") {
    await prisma.lesson.delete({ where: { id } });
  } else if (entity === "lesson_resource") {
    await prisma.lessonResource.delete({ where: { id } });
  } else if (entity === "live_class") {
    await prisma.liveClass.delete({ where: { id } });
  } else {
    return jsonError(
      c,
      "INVALID_DELETE",
      "Unsupported consultancy entity",
      400,
    );
  }

  await recordAdminActivity(prisma, {
    actorId: auth.ctx.user.id,
    action: `DELETE_CONSULTANCY_${entity.toUpperCase()}`,
    entityType: entity,
    entityId: id,
    ipAddress: getClientIp(c),
  });

  return jsonSuccess(c, { deleted: true, id });
});
