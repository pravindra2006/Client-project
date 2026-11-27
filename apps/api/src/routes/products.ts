import { Hono } from "hono";
import { productFilterSchema } from "@devashish/shared";
import type { WorkerBindings } from "../env";
import type { Prisma } from "../generated/prisma/client";
import { getDbClientFromEnv } from "../lib/guards";
import { PREVIEW_CATEGORIES, PREVIEW_PRODUCTS } from "../lib/preview-data";
import { jsonError, jsonSuccess } from "../lib/response";

export const productsRoutes = new Hono<{ Bindings: WorkerBindings }>();

productsRoutes.get("/", async (c) => {
  const parsed = productFilterSchema.safeParse(c.req.query());
  if (!parsed.success) {
    return jsonError(
      c,
      "INVALID_QUERY_PARAMS",
      parsed.error.issues[0]?.message ?? "Invalid product filter parameters.",
      400,
    );
  }

  const filters = parsed.data;
  const prisma = getDbClientFromEnv(c.env);

  if (!prisma) {
    if (c.env.LOCAL_PREVIEW_MODE === "true") {
      let list = [...PREVIEW_PRODUCTS];
      if (filters.category) {
        const matched = PREVIEW_CATEGORIES.find(
          (cat) => cat.slug === filters.category || cat.id === filters.category,
        );
        list = matched ? list.filter((p) => p.categoryId === matched.id) : [];
      }
      if (filters.family) {
        const f = filters.family.toLowerCase();
        list = list.filter((p) => p.fragranceFamily.toLowerCase() === f);
      }
      if (filters.industry) {
        list = list.filter((p) =>
          p.industries.includes(filters.industry as string),
        );
      }
      if (filters.moq) {
        const m = filters.moq.toLowerCase();
        list = list.filter((p) => p.moq.toLowerCase().includes(m));
      }
      if (filters.featured === "true") {
        list = list.filter((p) => p.isFeatured);
      }
      if (filters.q) {
        const q = filters.q.toLowerCase();
        list = list.filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            p.sku.toLowerCase().includes(q) ||
            p.fragranceFamily.toLowerCase().includes(q) ||
            (p.shortDescription ?? "").toLowerCase().includes(q),
        );
      }
      if (filters.sort === "name_asc") {
        list.sort((a, b) => a.name.localeCompare(b.name));
      } else if (filters.sort === "name_desc") {
        list.sort((a, b) => b.name.localeCompare(a.name));
      } else if (filters.sort === "price_asc") {
        list.sort((a, b) => (a.priceInr ?? 0) - (b.priceInr ?? 0));
      } else if (filters.sort === "price_desc") {
        list.sort((a, b) => (b.priceInr ?? 0) - (a.priceInr ?? 0));
      } else {
        list.sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured));
      }

      const families = Array.from(
        new Set(PREVIEW_PRODUCTS.map((p) => p.fragranceFamily)),
      ).sort();
      const industries = Array.from(
        new Set(PREVIEW_PRODUCTS.flatMap((p) => p.industries)),
      ).sort();
      const total = list.length;
      const start = (filters.page - 1) * filters.limit;
      const paged = list.slice(start, start + filters.limit);

      return jsonSuccess(
        c,
        {
          items: paged,
          categories: PREVIEW_CATEGORIES,
          facets: { families, industries },
        },
        {
          meta: {
            configured: true,
            previewMode: true,
            page: filters.page,
            limit: filters.limit,
            total,
            totalPages: total === 0 ? 0 : Math.ceil(total / filters.limit),
          },
        },
      );
    }
    return jsonSuccess(
      c,
      {
        items: [],
        categories: [],
        facets: { families: [], industries: [] },
      },
      {
        meta: {
          configured: false,
          page: filters.page,
          limit: filters.limit,
          total: 0,
          totalPages: 0,
        },
      },
    );
  }

  try {
    const categories = await prisma.category.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
    });

    const where: Prisma.ProductWhereInput = { status: "published" };

    if (filters.category) {
      const matched = categories.find(
        (cat) => cat.slug === filters.category || cat.id === filters.category,
      );
      if (!matched) {
        return jsonSuccess(
          c,
          { items: [], categories, facets: { families: [], industries: [] } },
          {
            meta: {
              configured: true,
              page: filters.page,
              limit: filters.limit,
              total: 0,
              totalPages: 0,
            },
          },
        );
      }
      const childIds = categories
        .filter((cat) => cat.parentId === matched.id)
        .map((cat) => cat.id);
      where.categoryId = { in: [matched.id, ...childIds] };
    }

    if (filters.family) {
      where.fragranceFamily = { equals: filters.family, mode: "insensitive" };
    }
    if (filters.industry) {
      where.industries = { has: filters.industry };
    }
    if (filters.moq) {
      where.moq = { contains: filters.moq, mode: "insensitive" };
    }
    if (filters.featured === "true") {
      where.isFeatured = true;
    }
    if (filters.q) {
      where.OR = [
        { name: { contains: filters.q, mode: "insensitive" } },
        { sku: { contains: filters.q, mode: "insensitive" } },
        { fragranceFamily: { contains: filters.q, mode: "insensitive" } },
        { shortDescription: { contains: filters.q, mode: "insensitive" } },
      ];
    }

    const orderBy: Prisma.ProductOrderByWithRelationInput[] =
      filters.sort === "name_asc"
        ? [{ name: "asc" }]
        : filters.sort === "name_desc"
          ? [{ name: "desc" }]
          : filters.sort === "price_asc"
            ? [{ priceInr: "asc" }]
            : filters.sort === "price_desc"
              ? [{ priceInr: "desc" }]
              : filters.sort === "newest"
                ? [{ createdAt: "desc" }]
                : [{ isFeatured: "desc" }, { name: "asc" }];

    const [items, total, facetRows] = await Promise.all([
      prisma.product.findMany({
        where,
        orderBy,
        skip: (filters.page - 1) * filters.limit,
        take: filters.limit,
      }),
      prisma.product.count({ where }),
      prisma.product.findMany({
        where: { status: "published" },
        select: { fragranceFamily: true, industries: true },
      }),
    ]);

    const familySet = new Set<string>();
    const industrySet = new Set<string>();
    for (const r of facetRows) {
      if (r.fragranceFamily) familySet.add(r.fragranceFamily);
      for (const ind of r.industries) {
        if (ind) industrySet.add(ind);
      }
    }

    return jsonSuccess(
      c,
      {
        items,
        categories,
        facets: {
          families: Array.from(familySet).sort(),
          industries: Array.from(industrySet).sort(),
        },
      },
      {
        meta: {
          configured: true,
          page: filters.page,
          limit: filters.limit,
          total,
          totalPages: total === 0 ? 0 : Math.ceil(total / filters.limit),
        },
      },
    );
  } catch (err) {
    return jsonError(
      c,
      "PRODUCTS_FETCH_FAILED",
      err instanceof Error ? err.message : "Failed to fetch products.",
      500,
    );
  }
});

productsRoutes.get("/:slug", async (c) => {
  const slug = c.req.param("slug");
  const prisma = getDbClientFromEnv(c.env);
  if (!prisma) {
    if (c.env.LOCAL_PREVIEW_MODE === "true") {
      const product = PREVIEW_PRODUCTS.find((p) => p.slug === slug);
      if (!product) {
        return jsonError(c, "PRODUCT_NOT_FOUND", "Product not found.", 404);
      }
      const category =
        PREVIEW_CATEGORIES.find((cat) => cat.id === product.categoryId) ?? null;
      return jsonSuccess(c, {
        configured: true,
        previewMode: true,
        product,
        category,
      });
    }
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
    product,
    category: product.category,
  });
});
