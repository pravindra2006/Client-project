import { Hono } from "hono";
import type { WorkerBindings } from "../../../env";
import { requireApiAdmin } from "../../../lib/auth";
import { csvResponse, jsonSuccess } from "../../../lib/http";

export const adminProductsGetRoute = new Hono<{ Bindings: WorkerBindings }>();

adminProductsGetRoute.get("/products", async (c) => {
  const auth = await requireApiAdmin(c, "/api/admin/products");
  if (!auth.ok) return auth.response;

  const format = c.req.query("format");
  const [categories, products] = await Promise.all([
    auth.ctx.prisma.category.findMany({ orderBy: { sortOrder: "asc" } }),
    auth.ctx.prisma.product.findMany({ orderBy: { updatedAt: "desc" } }),
  ]);

  if (format === "csv") {
    return csvResponse(
      "products-export.csv",
      [
        "sku",
        "name",
        "slug",
        "category_id",
        "fragrance_family",
        "industries",
        "moq",
        "price_inr",
        "show_price",
        "is_featured",
        "status",
      ],
      products.map((p) => [
        p.sku,
        p.name,
        p.slug,
        p.categoryId,
        p.fragranceFamily,
        Array.isArray(p.industries) ? p.industries.join("|") : "",
        p.moq,
        p.priceInr ? Number(p.priceInr) : null,
        p.showPrice,
        p.isFeatured,
        p.status,
      ]),
    );
  }

  return jsonSuccess(c, { categories, products });
});
