import { Hono } from "hono";
import type { WorkerBindings } from "../../../env";
import { jsonError } from "../../../lib/http";
import {
  getPreviewMediaObject,
  isPreviewAuthEnabled,
} from "../../../lib/preview";

export const storageGetPublicAssetRoutes = new Hono<{
  Bindings: WorkerBindings;
}>();

storageGetPublicAssetRoutes.get("/public/:key{.+}", async (c) => {
  const key = c.req.param("key");
  if (!c.env.R2_PUBLIC) {
    if (isPreviewAuthEnabled(c.env)) {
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
      "Media storage is temporarily unavailable.",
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
