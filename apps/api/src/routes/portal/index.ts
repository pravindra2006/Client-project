import { Hono } from "hono";
import { shortlistUpsertSchema } from "@devashish/shared";
import {
  exportShortlistCsv,
  getCustomerPortalOverview,
  listConsultancyLeads,
  listVendorShortlist,
  upsertVendorShortlist,
} from "../../domains";
import type { WorkerBindings } from "../../env";
import { requireApiAuth, requireEnrolledStudent } from "../../lib/auth";
import { jsonError, jsonSuccess } from "../../lib/http";

export const portalWorkspaceRoutes = new Hono<{ Bindings: WorkerBindings }>();

portalWorkspaceRoutes.get("/overview", async (c) => {
  const auth = await requireApiAuth(c);
  if (!auth.ok) return auth.response;

  const overview = await getCustomerPortalOverview(
    auth.ctx.prisma,
    auth.ctx.user.id,
  );
  return jsonSuccess(c, overview);
});

portalWorkspaceRoutes.get("/vendors", async (c) => {
  const guard = await requireEnrolledStudent(c);
  if (!guard.ok) return guard.response;

  const city = c.req.query("city")?.trim();
  const category = c.req.query("category")?.trim();
  const q = c.req.query("q")?.trim();

  const vendors = await guard.ctx.prisma.supplierResource.findMany({
    where: {
      isActive: true,
      ...(city ? { city: { equals: city } } : {}),
      ...(category ? { category: { equals: category } } : {}),
      ...(q
        ? {
            OR: [
              { supplierName: { contains: q } },
              { supplySpecialty: { contains: q } },
              { city: { contains: q } },
            ],
          }
        : {}),
    },
    orderBy: [{ city: "asc" }, { category: "asc" }, { supplierName: "asc" }],
  });

  return jsonSuccess(c, { vendors });
});

portalWorkspaceRoutes.get("/shortlist", async (c) => {
  const auth = await requireApiAuth(c);
  if (!auth.ok) return auth.response;

  const format = c.req.query("format");
  if (format === "csv") {
    const csv = await exportShortlistCsv(auth.ctx.prisma, auth.ctx.user.id);
    return new Response(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="my-vendor-shortlist.csv"',
      },
    });
  }

  const items = await listVendorShortlist(auth.ctx.prisma, auth.ctx.user.id);
  return jsonSuccess(c, { items });
});

portalWorkspaceRoutes.post("/shortlist", async (c) => {
  const auth = await requireApiAuth(c);
  if (!auth.ok) return auth.response;

  const parsed = shortlistUpsertSchema.safeParse(
    await c.req.json().catch(() => null),
  );
  if (!parsed.success) {
    return jsonError(
      c,
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Invalid shortlist item.",
      400,
    );
  }

  const item = await upsertVendorShortlist(
    auth.ctx.prisma,
    auth.ctx.user.id,
    parsed.data,
  );
  if (!item) {
    return jsonError(c, "VENDOR_NOT_FOUND", "Vendor not found.", 404);
  }

  return jsonSuccess(c, { item }, { status: 201 });
});

portalWorkspaceRoutes.delete("/shortlist/:vendorId", async (c) => {
  const auth = await requireApiAuth(c);
  if (!auth.ok) return auth.response;

  const vendorId = c.req.param("vendorId");
  await auth.ctx.prisma.vendorShortlist.deleteMany({
    where: { userId: auth.ctx.user.id, vendorId },
  });

  return jsonSuccess(c, { removed: true, vendorId });
});

portalWorkspaceRoutes.get("/roadmap", async (c) => {
  const auth = await requireApiAuth(c);
  if (!auth.ok) return auth.response;

  const assessment = await auth.ctx.prisma.businessAssessment.findFirst({
    where: { userId: auth.ctx.user.id },
    orderBy: { updatedAt: "desc" },
  });

  return jsonSuccess(c, { assessment });
});

portalWorkspaceRoutes.get("/enquiries", async (c) => {
  const auth = await requireApiAuth(c);
  if (!auth.ok) return auth.response;

  const leads = await listConsultancyLeads(auth.ctx.prisma, {
    userId: auth.ctx.user.id,
  });

  return jsonSuccess(c, { leads });
});

portalWorkspaceRoutes.get("/resources", async (c) => {
  const guard = await requireEnrolledStudent(c);
  if (!guard.ok) return guard.response;

  const resources = await guard.ctx.prisma.lessonResource.findMany({
    where: { moduleId: { in: guard.access.unlockedModuleIds } },
    orderBy: { sortOrder: "asc" },
  });
  return jsonSuccess(c, { resources });
});

portalWorkspaceRoutes.get("/enrollments", async (c) => {
  const auth = await requireApiAuth(c);
  if (!auth.ok) return auth.response;

  const enrollments = await auth.ctx.prisma.enrollment.findMany({
    where: { userId: auth.ctx.user.id },
    include: { package: true },
    orderBy: { createdAt: "desc" },
  });
  return jsonSuccess(c, { enrollments });
});

portalWorkspaceRoutes.get("/bookings", async (c) => {
  const guard = await requireEnrolledStudent(c);
  if (!guard.ok) return guard.response;

  const bookings = await guard.ctx.prisma.consultationBooking.findMany({
    where: { userId: guard.ctx.user.id },
    orderBy: { slotAt: "desc" },
  });
  return jsonSuccess(c, { bookings });
});
