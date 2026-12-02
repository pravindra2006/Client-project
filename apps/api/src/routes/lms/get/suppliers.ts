import { Hono } from "hono";
import type { WorkerBindings } from "../../../env";
import { requireEnrolledStudent } from "../../../lib/auth";
import { jsonSuccess } from "../../../lib/http";

export const lmsGetSuppliersRoutes = new Hono<{ Bindings: WorkerBindings }>();

lmsGetSuppliersRoutes.get("/suppliers", async (c) => {
  const guard = await requireEnrolledStudent(c);
  if (!guard.ok) return guard.response;

  const city = c.req.query("city")?.trim();
  const category = c.req.query("category")?.trim();
  const q = c.req.query("q")?.trim();

  const suppliers = await guard.ctx.prisma.supplierResource.findMany({
    where: {
      isActive: true,
      ...(city ? { city: { equals: city } } : {}),
      ...(category ? { category: { equals: category } } : {}),
      ...(q
        ? {
            OR: [
              { supplierName: { contains: q } },
              { supplySpecialty: { contains: q } },
              { instagramHandle: { contains: q } },
              { city: { contains: q } },
            ],
          }
        : {}),
    },
    orderBy: [{ city: "asc" }, { category: "asc" }, { supplierName: "asc" }],
  });

  const cities = Array.from(
    new Set(
      suppliers.map((s) => s.city).filter((x): x is string => Boolean(x)),
    ),
  ).sort();
  const categories = Array.from(
    new Set(suppliers.map((s) => s.category)),
  ).sort();

  return jsonSuccess(c, { suppliers, cities, categories });
});
