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

export const adminCmsDeleteRoute = new Hono<{ Bindings: WorkerBindings }>();

adminCmsDeleteRoute.delete("/cms", async (c) => {
  const auth = await requireApiAdmin(c, "/api/admin/cms");
  if (!auth.ok) return auth.response;

  const entity = c.req.query("entity");
  const id = c.req.query("id");
  if (!isValidUuid(id)) {
    return jsonError(
      c,
      "INVALID_DELETE",
      "Please select a valid item to remove.",
      400,
    );
  }

  const prisma = auth.ctx.prisma;
  if (entity === "navigation_items") {
    await prisma.navigationItem.delete({ where: { id } });
  } else if (entity === "testimonials") {
    await prisma.testimonial.delete({ where: { id } });
  } else if (entity === "gallery_items") {
    await prisma.galleryItem.delete({ where: { id } });
  } else if (entity === "cms_pages") {
    await prisma.cmsPage.delete({ where: { id } });
  } else {
    return jsonError(c, "INVALID_DELETE", "Unsupported entity", 400);
  }

  await recordAdminActivity(prisma, {
    actorId: auth.ctx.user.id,
    action: `DELETE_CMS_${entity.toUpperCase()}`,
    entityType: entity,
    entityId: id,
    ipAddress: getClientIp(c),
  });

  return jsonSuccess(c, { deleted: true, id });
});
