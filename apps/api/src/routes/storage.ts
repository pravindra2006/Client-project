import { Hono } from "hono";
import type { WorkerBindings } from "../env";
import { getActiveEnrollmentAccess, getDbClientFromEnv } from "../lib/guards";
import { getPreviewMediaObject } from "../lib/preview-admin";
import { verifySignedR2Token } from "../lib/r2-signed-url";
import { jsonError } from "../lib/response";

export const storageRoutes = new Hono<{ Bindings: WorkerBindings }>();

/**
 * Layer 4: Serves private R2 objects ONLY when a 60-second HMAC token is valid
 * AND the user still holds an active non-expired enrollment in Neon.
 */
storageRoutes.get("/private/stream", async (c) => {
  const token = c.req.query("token") ?? "";
  const secret = c.env.R2_SIGNING_SECRET;
  if (!secret || !c.env.R2_PRIVATE) {
    return jsonError(
      c,
      "STORAGE_NOT_CONFIGURED",
      "Private R2 bucket or signing secret is not configured.",
      503,
    );
  }

  const payload = await verifySignedR2Token(token, secret);
  if (!payload) {
    return jsonError(
      c,
      "SIGNED_URL_EXPIRED",
      "Signed URL is invalid or expired (60-second TTL).",
      403,
    );
  }

  const prisma = getDbClientFromEnv(c.env);
  if (!prisma) {
    return jsonError(
      c,
      "DATABASE_NOT_CONFIGURED",
      "Missing DATABASE_URL.",
      503,
    );
  }

  const access = await getActiveEnrollmentAccess(prisma, payload.userId);
  if (!access.unlocked) {
    return jsonError(
      c,
      "ENROLLMENT_REQUIRED",
      "Active enrollment required to access private consultancy media.",
      403,
    );
  }

  const obj = await c.env.R2_PRIVATE.get(payload.key);
  if (!obj) {
    return jsonError(c, "OBJECT_NOT_FOUND", "Private file not found.", 404);
  }

  const headers = new Headers();
  headers.set(
    "Content-Type",
    obj.httpMetadata?.contentType ?? "application/octet-stream",
  );
  headers.set("Cache-Control", "no-store, private");
  headers.set("X-Robots-Tag", "noindex, nofollow");

  return new Response(obj.body as unknown as BodyInit, {
    status: 200,
    headers,
  });
});

storageRoutes.get("/public/:key{.+}", async (c) => {
  const key = c.req.param("key");
  if (!c.env.R2_PUBLIC) {
    if (!c.env.DATABASE_URL && c.env.LOCAL_PREVIEW_MODE === "true") {
      const mem = getPreviewMediaObject(key);
      if (mem) {
        return new Response(mem.body, {
          status: 200,
          headers: {
            "Content-Type": mem.contentType,
            "Cache-Control": "public, max-age=86400",
          },
        });
      }
    }
    return jsonError(
      c,
      "PUBLIC_BUCKET_NOT_CONFIGURED",
      "Public R2 bucket is not configured.",
      503,
    );
  }

  const obj = await c.env.R2_PUBLIC.get(key);
  if (!obj) {
    return jsonError(c, "NOT_FOUND", "Media object not found.", 404);
  }

  const headers = new Headers();
  headers.set(
    "Content-Type",
    obj.httpMetadata?.contentType ?? "application/octet-stream",
  );
  headers.set("Cache-Control", "public, max-age=86400");

  return new Response(obj.body as unknown as BodyInit, {
    status: 200,
    headers,
  });
});
