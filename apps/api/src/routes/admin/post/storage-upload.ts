import { Hono } from "hono";
import type { WorkerBindings } from "../../../env";
import { requireApiAdmin } from "../../../lib/auth";
import {
  getClientIp,
  jsonError,
  jsonSuccess,
  recordAdminActivity,
} from "../../../lib/http";
import {
  isPreviewAuthEnabled,
  putPreviewMediaObject,
} from "../../../lib/preview";

export const adminStorageUploadPostRoute = new Hono<{
  Bindings: WorkerBindings;
}>();

function hasSupportedImageSignature(buffer: ArrayBuffer): boolean {
  const bytes = new Uint8Array(buffer.slice(0, 12));
  if (bytes.length < 4) return false;
  const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  const isPng =
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47;
  const isRiffWebp =
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50;
  const isFtypAvif =
    bytes.length >= 12 &&
    bytes[4] === 0x66 &&
    bytes[5] === 0x74 &&
    bytes[6] === 0x79 &&
    bytes[7] === 0x70;
  return isJpeg || isPng || isRiffWebp || isFtypAvif;
}

adminStorageUploadPostRoute.post("/storage/upload", async (c) => {
  const auth = await requireApiAdmin(c, "/api/admin/storage/upload");
  if (!auth.ok) return auth.response;

  const form = await c.req.formData().catch(() => null);
  const file = form?.get("file");
  const bucketChoice = form?.get("bucket");

  if (!(file instanceof File)) {
    return jsonError(
      c,
      "VALIDATION_ERROR",
      "Please select a file to upload.",
      400,
    );
  }

  const isPublic = bucketChoice === "public";
  const maxBytes = isPublic ? 10 * 1024 * 1024 : 50 * 1024 * 1024;
  if (file.size > maxBytes) {
    return jsonError(
      c,
      "FILE_TOO_LARGE",
      `File is too large. Maximum allowed size is ${isPublic ? "10 MB" : "50 MB"}.`,
      400,
    );
  }

  const buffer = await file.arrayBuffer();
  const allowedPublicMime = [
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/avif",
  ];

  if (isPublic) {
    if (
      !file.type ||
      !allowedPublicMime.includes(file.type) ||
      !hasSupportedImageSignature(buffer)
    ) {
      return jsonError(
        c,
        "UNSUPPORTED_IMAGE_TYPE",
        "Please upload a JPG, PNG, WebP, or AVIF image (1:1 or 4:5 supported).",
        400,
      );
    }
  } else {
    const allowedPrivateMime = [
      "application/pdf",
      "video/mp4",
      "video/webm",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "text/csv",
      "image/jpeg",
      "image/png",
      "image/webp",
    ];
    if (file.type && !allowedPrivateMime.includes(file.type)) {
      return jsonError(
        c,
        "UNSUPPORTED_FILE_TYPE",
        "Please upload a PDF, MP4/WebM video, spreadsheet, CSV, or image file.",
        400,
      );
    }
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const key = `${Date.now()}-${safeName}`;
  const contentType = file.type || "application/octet-stream";

  const bucket = isPublic ? c.env.R2_PUBLIC : c.env.R2_PRIVATE;
  if (bucket) {
    await bucket.put(key, buffer, {
      httpMetadata: { contentType },
    });
  } else if (isPreviewAuthEnabled(c.env)) {
    putPreviewMediaObject(key, buffer, contentType);
  } else {
    console.error("[Storage Upload] Missing storage bucket binding.", {
      isPublic,
    });
    return jsonError(
      c,
      "STORAGE_NOT_CONFIGURED",
      "Direct file upload is not enabled in card-free mode. Use /images/... or an image link instead.",
      503,
    );
  }

  await recordAdminActivity(auth.ctx.prisma, {
    actorId: auth.ctx.user.id,
    action: "UPLOAD_R2_OBJECT",
    entityType: isPublic ? "R2_PUBLIC" : "R2_PRIVATE",
    entityId: key,
    ipAddress: getClientIp(c),
  });

  return jsonSuccess(
    c,
    {
      key,
      publicUrl: isPublic ? `/api/storage/public/${key}` : null,
    },
    { status: 201 },
  );
});
