import type { Context } from "hono";
import { toCsv } from "@devashish/shared";
import type { DbClient } from "../../db/prisma";
import { createPrismaClient } from "../../db/prisma";
import type { WorkerBindings } from "../../env";
import { getPreviewPrismaClient, isPreviewAuthEnabled } from "../preview";

export function getDbClientFromEnv(env: WorkerBindings): DbClient | null {
  if (!env.DATABASE_URL) return null;
  return createPrismaClient(env.DATABASE_URL);
}

export function resolvePrismaContext(env: WorkerBindings): {
  prisma: DbClient | null;
  previewMode: boolean;
} {
  const realPrisma = getDbClientFromEnv(env);
  if (realPrisma) {
    return { prisma: realPrisma, previewMode: false };
  }
  const previewMode = isPreviewAuthEnabled(env);
  return {
    prisma: previewMode ? getPreviewPrismaClient() : null,
    previewMode,
  };
}

export function getClientIp(c: Context<{ Bindings: WorkerBindings }>): string {
  return (
    c.req.header("cf-connecting-ip") ||
    c.req.header("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown"
  );
}

export function getApiBaseUrl(
  c: Context<{ Bindings: WorkerBindings }>,
): string {
  return (c.env.API_URL ?? "").replace(/\/$/, "");
}

export function csvResponse(
  filename: string,
  headers: string[],
  rows: Array<Array<string | number | boolean | null | undefined>>,
): Response {
  const csv = toCsv(headers, rows);
  return new Response(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidUuid(value: string | undefined | null): value is string {
  return Boolean(value && UUID_REGEX.test(value));
}
