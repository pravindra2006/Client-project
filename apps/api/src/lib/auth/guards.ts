import type { Context } from "hono";
import type { DbClient } from "../../db/prisma";
import type { WorkerBindings } from "../../env";
import type {
  AuthenticatedContext,
  StudentEnrollmentAccess,
} from "../../types";
import { createAuth } from "./better-auth";
import { recordAdminActivity } from "../http/audit";
import { getClientIp, getDbClientFromEnv } from "../http/request";
import { jsonError } from "../http/response";
import {
  getPreviewPrismaClient,
  verifyPreviewSessionRequest,
} from "../preview";

export { getDbClientFromEnv };
export type { AuthenticatedContext, StudentEnrollmentAccess };

// Per-request cache so router-level and handler-level guards share one lookup.
const authContextCache = new WeakMap<
  Request,
  Promise<AuthenticatedContext | null>
>();

export function getAuthenticatedContext(
  c: Context<{ Bindings: WorkerBindings }>,
): Promise<AuthenticatedContext | null> {
  const cached = authContextCache.get(c.req.raw);
  if (cached) return cached;
  const pending = loadAuthenticatedContext(c);
  authContextCache.set(c.req.raw, pending);
  return pending;
}

async function loadAuthenticatedContext(
  c: Context<{ Bindings: WorkerBindings }>,
): Promise<AuthenticatedContext | null> {
  const prisma = getDbClientFromEnv(c.env);
  if (!prisma) {
    const previewUser = await verifyPreviewSessionRequest(
      c.req.raw.headers,
      c.env,
    );
    if (!previewUser) return null;
    return {
      prisma: getPreviewPrismaClient(),
      user: previewUser,
    };
  }

  const auth = createAuth(prisma, c.env);
  const sessionResult = await auth.api.getSession({
    headers: c.req.raw.headers,
  });

  if (!sessionResult?.user?.id) {
    return null;
  }

  const user = await prisma.user.findUnique({
    where: { id: sessionResult.user.id },
  });

  if (!user) return null;
  return { prisma, user };
}

export async function requireApiAuth(
  c: Context<{ Bindings: WorkerBindings }>,
): Promise<
  { ok: true; ctx: AuthenticatedContext } | { ok: false; response: Response }
> {
  const ctx = await getAuthenticatedContext(c);
  if (!ctx) {
    return {
      ok: false,
      response: jsonError(c, "UNAUTHORIZED", "Authentication required.", 401),
    };
  }
  if (ctx.user.status !== "active") {
    return {
      ok: false,
      response: jsonError(
        c,
        "ACCOUNT_SUSPENDED",
        "Your account is suspended.",
        403,
      ),
    };
  }
  return { ok: true, ctx };
}

export async function requireApiAdmin(
  c: Context<{ Bindings: WorkerBindings }>,
  routePath = "/api/admin",
): Promise<
  { ok: true; ctx: AuthenticatedContext } | { ok: false; response: Response }
> {
  const auth = await requireApiAuth(c);
  if (!auth.ok) return auth;

  if (auth.ctx.user.role !== "admin" && auth.ctx.user.role !== "super_admin") {
    await recordAdminActivity(auth.ctx.prisma, {
      actorId: auth.ctx.user.id,
      action: "UNAUTHORIZED_ADMIN_ACCESS",
      entityType: "route",
      entityId: routePath,
      diffJson: { routePath },
      ipAddress: getClientIp(c),
    });

    return {
      ok: false,
      response: jsonError(
        c,
        "FORBIDDEN",
        "Administrator privileges are required.",
        403,
      ),
    };
  }

  return auth;
}

export async function getActiveEnrollmentAccess(
  prisma: DbClient,
  userId: string,
): Promise<StudentEnrollmentAccess> {
  const now = new Date();
  const activeEnrollments = await prisma.enrollment.findMany({
    where: {
      userId,
      status: "active",
      OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
    },
    include: { package: true },
    orderBy: { createdAt: "desc" },
  });

  if (activeEnrollments.length === 0) {
    return {
      unlocked: false,
      activeEnrollments: [],
      unlockedPackageIds: [],
      unlockedModuleIds: [],
      totalConsultationCredits: 0,
      earliestExpiry: null,
    };
  }

  const unlockedPackageIds = Array.from(
    new Set(activeEnrollments.map((e) => e.packageId)),
  );
  const pkgModules = await prisma.packageModule.findMany({
    where: { packageId: { in: unlockedPackageIds } },
  });

  const unlockedModuleIds = Array.from(
    new Set(pkgModules.map((pm) => pm.moduleId)),
  );

  const totalConsultationCredits = activeEnrollments.reduce(
    (sum, e) => sum + e.package.consultationCredits,
    0,
  );

  const expiries = activeEnrollments
    .map((e) => e.expiresAt?.toISOString() ?? null)
    .filter((d): d is string => Boolean(d))
    .sort();

  return {
    unlocked: true,
    activeEnrollments,
    unlockedPackageIds,
    unlockedModuleIds,
    totalConsultationCredits,
    earliestExpiry: expiries[0] ?? null,
  };
}

export async function requireEnrolledStudent(
  c: Context<{ Bindings: WorkerBindings }>,
): Promise<
  | {
      ok: true;
      ctx: AuthenticatedContext;
      access: StudentEnrollmentAccess;
    }
  | { ok: false; response: Response }
> {
  const auth = await requireApiAuth(c);
  if (!auth.ok) return auth;

  const access = await getActiveEnrollmentAccess(
    auth.ctx.prisma,
    auth.ctx.user.id,
  );

  if (!access.unlocked) {
    return {
      ok: false,
      response: jsonError(
        c,
        "ENROLLMENT_REQUIRED",
        "Consultancy content is strictly locked. Complete package payment to unlock.",
        403,
      ),
    };
  }

  return { ok: true, ctx: auth.ctx, access };
}
