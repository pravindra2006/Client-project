import { Hono } from "hono";
import { enquiryPatchSchema } from "@devashish/shared";
import type { WorkerBindings } from "../../../env";
import { requireApiAdmin } from "../../../lib/auth";
import {
  getClientIp,
  jsonError,
  jsonSuccess,
  recordAdminActivity,
} from "../../../lib/http";

export const adminEnquiriesPatchRoute = new Hono<{
  Bindings: WorkerBindings;
}>();

adminEnquiriesPatchRoute.patch("/enquiries", async (c) => {
  const auth = await requireApiAdmin(c, "/api/admin/enquiries");
  if (!auth.ok) return auth.response;

  const parsed = enquiryPatchSchema.safeParse(
    await c.req.json().catch(() => null),
  );
  if (!parsed.success) {
    return jsonError(c, "VALIDATION_ERROR", "Invalid enquiry update.", 400);
  }

  const updated = await auth.ctx.prisma.enquiry.update({
    where: { id: parsed.data.id },
    data: {
      ...(parsed.data.status ? { status: parsed.data.status } : {}),
      ...(parsed.data.internalNotes !== undefined
        ? { internalNotes: parsed.data.internalNotes }
        : {}),
    },
  });

  await recordAdminActivity(auth.ctx.prisma, {
    actorId: auth.ctx.user.id,
    action: "UPDATE_ENQUIRY_CRM",
    entityType: "enquiries",
    entityId: updated.id,
    ipAddress: getClientIp(c),
  });

  return jsonSuccess(c, updated);
});
