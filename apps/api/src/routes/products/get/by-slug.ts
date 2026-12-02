import { Hono } from "hono";
import type { WorkerBindings } from "../../../env";
import {
  jsonError,
  jsonSuccess,
  resolvePrismaContext,
} from "../../../lib/http";

export const productsGetBySlugRoutes = new Hono<{ Bindings: WorkerBindings }>();

productsGetBySlugRoutes.get("/:slug", async (c) => {
  const slug = c.req.param("slug");
  const { prisma, previewMode } = resolvePrismaContext(c.env);
  if (!prisma) {
    return jsonSuccess(c, { configured: false, product: null, category: null });
  }

  const product = await prisma.product.findFirst({
    where: { slug, status: "published" },
    include: { category: true },
  });

  if (!product) {
    return jsonError(c, "PRODUCT_NOT_FOUND", "Product not found.", 404);
  }

  return jsonSuccess(c, {
    configured: true,
    previewMode,
    product,
    category: product.category,
  });
});
