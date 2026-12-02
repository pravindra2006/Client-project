import type { DbClient } from "../../db/prisma";
import type { Prisma } from "../../generated/prisma/client";

export async function recordAdminActivity(
  prisma: DbClient,
  params: {
    actorId: string | null;
    action: string;
    entityType: string;
    entityId?: string | null;
    diffJson?: Record<string, unknown>;
    ipAddress?: string | null;
  },
) {
  try {
    await prisma.activityLog.create({
      data: {
        actorId: params.actorId,
        action: params.action,
        entityType: params.entityType,
        entityId: params.entityId ?? null,
        diffJson: (params.diffJson ?? {}) as Prisma.InputJsonValue,
        ipAddress: params.ipAddress ?? null,
      },
    });
  } catch {
    // Audit logging failures should not block admin action responses
  }
}
