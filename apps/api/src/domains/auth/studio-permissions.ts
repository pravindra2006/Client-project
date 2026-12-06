import type { Context } from "hono";
import type { StudioRole } from "@devashish/shared";
import type { WorkerBindings } from "../../env";
import { requireApiAuth, type AuthenticatedContext } from "../../lib/auth";
import { getClientIp, jsonError, recordAdminActivity } from "../../lib/http";

export type StudioPermission =
  | "cms:write"
  | "cms:publish"
  | "catalog:write"
  | "vendors:write"
  | "leads:read"
  | "leads:write"
  | "learning:write"
  | "analytics:read";

const ROLE_PERMISSION_MAP: Record<StudioRole, StudioPermission[] | ["*"]> = {
  super_admin: ["*"],
  admin: ["*"],
  content_manager: ["cms:write", "cms:publish", "analytics:read"],
  vendor_manager: ["catalog:write", "vendors:write", "analytics:read"],
  crm_operator: ["leads:read", "leads:write", "analytics:read"],
  learning_manager: ["learning:write", "analytics:read"],
  customer: [],
  organization_member: [],
};

export async function requireStudioPermission(
  c: Context<{ Bindings: WorkerBindings }>,
  permission: StudioPermission,
  routePath: string,
): Promise<
  { ok: true; ctx: AuthenticatedContext } | { ok: false; response: Response }
> {
  const auth = await requireApiAuth(c);
  if (!auth.ok) return auth;

  const user = auth.ctx.user;
  if (user.role === "super_admin" || user.role === "admin") {
    return auth;
  }

  const membership = await auth.ctx.prisma.organizationMember.findFirst({
    where: { userId: user.id },
  });

  const studioRole = (membership?.studioRole ?? "customer") as StudioRole;
  const rolePerms = ROLE_PERMISSION_MAP[studioRole] ?? [];
  const customPerms = Array.isArray(membership?.permissionsJson)
    ? (membership.permissionsJson as string[])
    : [];

  const allowed =
    rolePerms.includes("*" as never) ||
    rolePerms.includes(permission as never) ||
    customPerms.includes("*") ||
    customPerms.includes(permission);

  if (!allowed) {
    await recordAdminActivity(auth.ctx.prisma, {
      actorId: user.id,
      action: "UNAUTHORIZED_STUDIO_ACCESS",
      entityType: "route",
      entityId: routePath,
      diffJson: { requiredPermission: permission },
      ipAddress: getClientIp(c),
    });
    return {
      ok: false,
      response: jsonError(
        c,
        "FORBIDDEN",
        "Insufficient studio permissions for this action.",
        403,
      ),
    };
  }

  return auth;
}
