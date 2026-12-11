import type { D1Database } from "@cloudflare/workers-types";
import { PrismaD1 } from "@prisma/adapter-d1";
import { PrismaClient } from "../generated/prisma/client";

// One client per D1 binding per isolate, instead of one per request.
const clients = new WeakMap<D1Database, PrismaClient>();

/**
 * Returns a Cloudflare Worker-compatible PrismaClient backed by Cloudflare D1,
 * reused across requests handled by the same isolate.
 */
export function createPrismaClient(db: D1Database): PrismaClient {
  let client = clients.get(db);
  if (!client) {
    client = new PrismaClient({ adapter: new PrismaD1(db) });
    clients.set(db, client);
  }
  return client;
}

export type DbClient = PrismaClient;
