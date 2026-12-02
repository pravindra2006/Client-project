import { Hono } from "hono";
import type { WorkerBindings } from "../../../env";
import {
  getActiveEnrollmentAccess,
  getDbClientFromEnv,
} from "../../../lib/auth";
import { jsonError } from "../../../lib/http";
import {
  getPreviewMediaObject,
  getPreviewPrismaClient,
  isPreviewAuthEnabled,
} from "../../../lib/preview";
import { verifySignedR2Token } from "../../../lib/security";

export const storageGetPrivateStreamRoutes = new Hono<{
  Bindings: WorkerBindings;
}>();

/**
 * Layer 4: Serves private R2 objects ONLY when a 60-second HMAC token is valid
 * AND the user still holds an active non-expired enrollment in Neon.
 */
storageGetPrivateStreamRoutes.get("/private/stream", async (c) => {
  const token = c.req.query("token") ?? "";
  const secret = c.env.R2_SIGNING_SECRET;
  const previewEnabled = isPreviewAuthEnabled(c.env);
  if (!secret || (!c.env.R2_PRIVATE && !previewEnabled)) {
    console.error("[Private Stream] Storage secret or bucket missing.");
    return jsonError(
      c,
      "STORAGE_NOT_CONFIGURED",
      "This resource is temporarily unavailable.",
      503,
    );
  }

  const payload = await verifySignedR2Token(token, secret);
  if (!payload) {
    return jsonError(
      c,
      "SIGNED_URL_EXPIRED",
      "Your download link has expired. Please click Download again.",
      403,
    );
  }

  const db =
    getDbClientFromEnv(c.env) ??
    (previewEnabled ? getPreviewPrismaClient() : null);
  if (!db) {
    console.error("[Private Stream] Database client missing.");
    return jsonError(
      c,
      "DATABASE_NOT_CONFIGURED",
      "Service is temporarily unavailable.",
      503,
    );
  }

  const access = await getActiveEnrollmentAccess(db, payload.userId);
  if (!access.unlocked) {
    return jsonError(
      c,
      "ENROLLMENT_REQUIRED",
      "An active membership plan is required to access this file.",
      403,
    );
  }

  if (!c.env.R2_PRIVATE) {
    const mem = getPreviewMediaObject(payload.key);
    if (!mem) {
      return jsonError(
        c,
        "OBJECT_NOT_FOUND",
        "Requested file was not found.",
        404,
      );
    }
    return new Response(mem.body, {
      status: 200,
      headers: {
        "Content-Type": mem.contentType,
        "Cache-Control": "no-store, private",
        "X-Robots-Tag": "noindex, nofollow",
      },
    });
  }

  const obj = await c.env.R2_PRIVATE.get(payload.key);
  if (!obj) {
    return jsonError(
      c,
      "OBJECT_NOT_FOUND",
      "Requested file was not found.",
      404,
    );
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
