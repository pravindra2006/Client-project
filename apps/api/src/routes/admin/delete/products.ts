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

export const adminProductsDeleteRoute = new Hono<{
  Bindings: WorkerBindings;
}>();

adminProductsDeleteRoute.delete("/products", async (c) => {
  const auth = await requireApiAdmin(c, "/api/admin/products");
  if (!auth.ok) return auth.response;

  const id = c.req.query("id");
  const entity = c.req.query("entity") ?? "product";
  if (!isValidUuid(id)) {
    return jsonError(
      c,
      "VALIDATION_ERROR",
      "Please select a valid item to remove.",
      400,
    );
  }

  if (entity === "category") {
    await auth.ctx.prisma.category.delete({ where: { id } });
  } else if (entity === "product") {
    await auth.ctx.prisma.product.delete({ where: { id } });
  } else {
    return jsonError(c, "INVALID_DELETE", "Unsupported product entity", 400);
  }

  await recordAdminActivity(auth.ctx.prisma, {
    actorId: auth.ctx.user.id,
    action: `DELETE_${entity.toUpperCase()}`,
    entityType: entity === "category" ? "categories" : "products",
    entityId: id,
    ipAddress: getClientIp(c),
  });

  return jsonSuccess(c, { deleted: true, id });
});
