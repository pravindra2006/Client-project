import { Hono } from "hono";
import type { WorkerBindings } from "../../../env";
import { requireApiAdmin } from "../../../lib/auth";
import { mapPackageToDto } from "../../../domains/vendor-directory/package-access";
import { getMergedConsultancyConfig } from "../../../lib/catalog";
import { jsonSuccess } from "../../../lib/http";

export const adminConsultancyGetRoute = new Hono<{
  Bindings: WorkerBindings;
}>();

adminConsultancyGetRoute.get("/consultancy", async (c) => {
  const auth = await requireApiAdmin(c, "/api/admin/consultancy");
  if (!auth.ok) return auth.response;

  const prisma = auth.ctx.prisma;
  const [
    consultancyConfig,
    packages,
    serviceCategories,
    modules,
    lessons,
    resources,
    suppliers,
    liveClasses,
    bookings,
    consultancyLeads,
  ] = await Promise.all([
    getMergedConsultancyConfig(prisma),
    prisma.package.findMany({
      include: { packageModules: true },
      orderBy: { sortOrder: "asc" },
    }),
    prisma.serviceCategory.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
    }),
    prisma.module.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.lesson.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.lessonResource.findMany({ orderBy: { sortOrder: "asc" } }),
    prisma.supplierResource.findMany({
      orderBy: [{ city: "asc" }, { category: "asc" }, { supplierName: "asc" }],
    }),
    prisma.liveClass.findMany({ orderBy: { scheduledAt: "asc" } }),
    prisma.consultationBooking.findMany({ orderBy: { slotAt: "desc" } }),
    prisma.enquiry.findMany({
      where: { sourcePage: "/consultancy" },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return jsonSuccess(c, {
    consultancyConfig,
    packages: packages.map((p) => mapPackageToDto(p, serviceCategories)),
    modules,
    lessons,
    resources,
    suppliers,
    liveClasses,
    bookings,
    consultancyLeads,
  });
});
