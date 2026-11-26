import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient } from "../generated/prisma/client";

/**
 * Instantiates a Cloudflare Worker-compatible PrismaClient backed by Neon Serverless.
 */
export function createPrismaClient(databaseUrl: string): PrismaClient {
  const adapter = new PrismaNeon({ connectionString: databaseUrl });
  return new PrismaClient({ adapter });
}

export type DbClient = PrismaClient;
