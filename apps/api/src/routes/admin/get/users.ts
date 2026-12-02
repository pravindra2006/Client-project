import { Hono } from "hono";
import type { AdminUserRowDto, AdminUsersStats } from "@devashish/shared";
import type { WorkerBindings } from "../../../env";
import { requireApiAdmin } from "../../../lib/auth";
import { jsonSuccess } from "../../../lib/http";

export const adminUsersGetRoute = new Hono<{ Bindings: WorkerBindings }>();

function resolveSignIn(providers: string[]): AdminUserRowDto["signInMethod"] {
  const hasGoogle = providers.includes("google");
  const hasEmail = providers.includes("credential");
  if (hasGoogle && hasEmail) return "mixed";
  if (hasGoogle) return "google";
  return "email";
}

adminUsersGetRoute.get("/users", async (c) => {
  const auth = await requireApiAdmin(c, "/api/admin/users");
  if (!auth.ok) return auth.response;

  const now = new Date();
  const [users, activityLogs] = await Promise.all([
    auth.ctx.prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        accounts: { select: { providerId: true } },
        sessions: {
          orderBy: { createdAt: "desc" },
          take: 1,
          select: {
            createdAt: true,
            expiresAt: true,
            ipAddress: true,
          },
        },
      },
    }),
    auth.ctx.prisma.activityLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
  ]);

  const rows: AdminUserRowDto[] = users.map((user) => {
    const accounts = user.accounts ?? [];
    const providers = Array.from(
      new Set(accounts.map((account) => account.providerId)),
    );
    const latestSession = (user.sessions ?? [])[0] ?? null;
    const isOnline = Boolean(
      latestSession?.expiresAt && latestSession.expiresAt > now,
    );

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      companyName: user.companyName,
      role: user.role,
      status: user.status,
      createdAt: user.createdAt.toISOString(),
      emailVerified: user.emailVerified,
      signInMethod: resolveSignIn(providers),
      providers,
      lastLoginAt: latestSession?.createdAt.toISOString() ?? null,
      lastLoginIp: latestSession?.ipAddress ?? null,
      isOnline,
    };
  });

  const stats: AdminUsersStats = {
    totalUsers: rows.length,
    googleUsers: rows.filter((row) => row.providers.includes("google")).length,
    emailUsers: rows.filter((row) => row.providers.includes("credential"))
      .length,
    onlineNow: rows.filter((row) => row.isOnline).length,
    activeMembers: rows.filter((row) => row.status === "active").length,
    suspendedUsers: rows.filter((row) => row.status === "suspended").length,
  };

  return jsonSuccess(c, { users: rows, activityLogs, stats });
});
