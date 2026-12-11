import { Hono } from "hono";
import type { WorkerBindings } from "../../env";
import { requireApiAdmin, requireApiAuth } from "../../lib/auth";
import { jsonError } from "../../lib/http";
import { adminCouponsRoutes } from "./coupons";
import { adminDeleteRoutes } from "./delete";
import { adminGetRoutes } from "./get";
import { adminPatchRoutes } from "./patch";
import { adminPostRoutes } from "./post";
import { adminPutRoutes } from "./put";
import { adminStudioRoutes } from "./studio";

export const adminRoutes = new Hono<{ Bindings: WorkerBindings }>();

const STAFF_STUDIO_ROLES = [
  "content_manager",
  "vendor_manager",
  "crm_operator",
  "learning_manager",
];

/**
 * Secure-by-default gate for every /api/admin route. Handlers still enforce
 * their specific permission; this guarantees that a newly added route can
 * never be reachable by anonymous users or customers if its own check is
 * forgotten. Studio routes admit studio staff roles; everything else requires
 * admin / super_admin.
 */
adminRoutes.use("*", async (c, next) => {
  if (c.req.method === "OPTIONS") return next();
  if (!c.req.path.startsWith("/api/admin/studio")) {
    const admin = await requireApiAdmin(c, c.req.path);
    if (!admin.ok) return admin.response;
    return next();
  }
  const auth = await requireApiAuth(c);
  if (!auth.ok) return auth.response;
  const { user, prisma } = auth.ctx;
  if (user.role === "admin" || user.role === "super_admin") return next();
  const membership = await prisma.organizationMember.findFirst({
    where: { userId: user.id },
  });
  const hasCustomPerms =
    Array.isArray(membership?.permissionsJson) &&
    membership.permissionsJson.length > 0;
  if (
    !membership ||
    (!STAFF_STUDIO_ROLES.includes(membership.studioRole) && !hasCustomPerms)
  ) {
    return jsonError(c, "FORBIDDEN", "Staff access is required.", 403);
  }
  return next();
});

adminRoutes.route("/", adminCouponsRoutes);
adminRoutes.route("/", adminGetRoutes);
adminRoutes.route("/", adminPostRoutes);
adminRoutes.route("/", adminPutRoutes);
adminRoutes.route("/", adminPatchRoutes);
adminRoutes.route("/", adminDeleteRoutes);
adminRoutes.route("/studio", adminStudioRoutes);
