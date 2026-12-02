import { Hono } from "hono";
import type { WorkerBindings } from "../../../env";
import { requireApiAdmin } from "../../../lib/auth";
import { csvResponse, jsonSuccess } from "../../../lib/http";

export const adminEnquiriesGetRoute = new Hono<{ Bindings: WorkerBindings }>();

adminEnquiriesGetRoute.get("/enquiries", async (c) => {
  const auth = await requireApiAdmin(c, "/api/admin/enquiries");
  if (!auth.ok) return auth.response;

  const format = c.req.query("format");
  const enquiries = await auth.ctx.prisma.enquiry.findMany({
    orderBy: { createdAt: "desc" },
  });

  if (format === "csv") {
    return csvResponse(
      "b2b-enquiries.csv",
      [
        "id",
        "created_at",
        "name",
        "company_name",
        "business_type",
        "email",
        "phone",
        "city",
        "quantity_req",
        "status",
        "internal_notes",
      ],
      enquiries.map((e) => [
        e.id,
        e.createdAt.toISOString(),
        e.name,
        e.companyName,
        e.businessType,
        e.email,
        e.phone,
        e.city,
        e.quantityReq,
        e.status,
        e.internalNotes,
      ]),
    );
  }

  return jsonSuccess(c, { enquiries });
});
