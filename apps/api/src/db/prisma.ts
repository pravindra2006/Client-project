import type { D1Database } from "@cloudflare/workers-types";
import { PrismaD1 } from "@prisma/adapter-d1";
import { PrismaClient } from "../generated/prisma/client";

/**
 * Instantiates a Cloudflare Worker-compatible PrismaClient backed by Cloudflare D1.
 */
export function createPrismaClient(db: D1Database): PrismaClient {
  const adapter = new PrismaD1(db);
  return new PrismaClient({ adapter });
}

export type DbClient = PrismaClient;
