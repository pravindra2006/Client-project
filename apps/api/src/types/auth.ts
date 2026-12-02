import type { DbClient } from "../db/prisma";
import type { Enrollment, Package, User } from "../generated/prisma/client";

export interface AuthenticatedContext {
  prisma: DbClient;
  user: User;
}

export interface StudentEnrollmentAccess {
  unlocked: boolean;
  activeEnrollments: Array<Enrollment & { package: Package }>;
  unlockedPackageIds: string[];
  unlockedModuleIds: string[];
  totalConsultationCredits: number;
  earliestExpiry: string | null;
}
