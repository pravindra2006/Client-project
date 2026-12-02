import { Hono } from "hono";
import type { WorkerBindings } from "../../../env";
import { requireEnrolledStudent } from "../../../lib/auth";
import { jsonError, jsonSuccess } from "../../../lib/http";
import { createPrivateStreamUrl, getWatermarkIdentity } from "../helpers";

export const lmsGetResourceSignedUrlRoutes = new Hono<{
  Bindings: WorkerBindings;
}>();

lmsGetResourceSignedUrlRoutes.get("/resources/:id/signed-url", async (c) => {
  const id = c.req.param("id");
  const guard = await requireEnrolledStudent(c);
  if (!guard.ok) return guard.response;

  const resource = await guard.ctx.prisma.lessonResource.findUnique({
    where: { id },
  });

  if (!resource) {
    return jsonError(c, "RESOURCE_NOT_FOUND", "Resource not found.", 404);
  }

  if (!guard.access.unlockedModuleIds.includes(resource.moduleId)) {
    return jsonError(
      c,
      "MODULE_LOCKED",
      "Your active package does not unlock this resource.",
      403,
    );
  }

  const watermarkIdentity = getWatermarkIdentity(guard.ctx.user);

  if (resource.resourceType === "link" && resource.externalUrl) {
    return jsonSuccess(c, {
      signedUrl: resource.externalUrl,
      expiresInSeconds: null,
      watermarkIdentity,
    });
  }

  const signedUrl = resource.storagePath
    ? await createPrivateStreamUrl(c, resource.storagePath, guard.ctx.user.id)
    : null;

  if (!signedUrl) {
    console.error(
      "[LMS Signed URL] Missing storage object or R2_SIGNING_SECRET.",
      {
        resourceId: id,
      },
    );
    return jsonError(
      c,
      "RESOURCE_FILE_MISSING",
      "This download file is currently unavailable. Please contact support.",
      404,
    );
  }

  return jsonSuccess(c, {
    signedUrl,
    expiresInSeconds: 60,
    watermarkIdentity,
  });
});
