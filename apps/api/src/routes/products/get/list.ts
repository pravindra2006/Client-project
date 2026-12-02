import { Hono } from "hono";
import { productFilterSchema } from "@devashish/shared";
import type { WorkerBindings } from "../../../env";
import type { Prisma } from "../../../generated/prisma/client";
import {
  jsonError,
  jsonSuccess,
  resolvePrismaContext,
} from "../../../lib/http";

export const productsGetListRoutes = new Hono<{ Bindings: WorkerBindings }>();

productsGetListRoutes.get("/", async (c) => {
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
  const { prisma, previewMode } = resolvePrismaContext(c.env);

  if (!prisma) {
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
    where.fragranceFamily = { equals: filters.family };
  }
  if (filters.moq) {
    where.moq = { contains: filters.moq };
  }
  if (filters.featured === "true") {
    where.isFeatured = true;
  }
  if (filters.q) {
    where.OR = [
      { name: { contains: filters.q } },
      { sku: { contains: filters.q } },
      { fragranceFamily: { contains: filters.q } },
      { shortDescription: { contains: filters.q } },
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

  const facetRowsPromise = prisma.product.findMany({
    where: { status: "published" },
    select: { fragranceFamily: true, industries: true },
  });

  let items;
  let total: number;

  if (filters.industry) {
    const allMatched = await prisma.product.findMany({ where, orderBy });
    const filtered = allMatched.filter((p) => {
      const inds = Array.isArray(p.industries) ? p.industries : [];
      return inds.some(
        (ind) =>
          typeof ind === "string" &&
          ind.toLowerCase() === filters.industry.toLowerCase(),
      );
    });
    total = filtered.length;
    const start = (filters.page - 1) * filters.limit;
    items = filtered.slice(start, start + filters.limit);
  } else {
    [items, total] = await Promise.all([
      prisma.product.findMany({
        where,
        orderBy,
        skip: (filters.page - 1) * filters.limit,
        take: filters.limit,
      }),
      prisma.product.count({ where }),
    ]);
  }

  const facetRows = await facetRowsPromise;
  const familySet = new Set<string>();
  const industrySet = new Set<string>();
  for (const r of facetRows) {
    if (r.fragranceFamily) familySet.add(r.fragranceFamily);
    const inds = Array.isArray(r.industries) ? r.industries : [];
    for (const ind of inds) {
      if (typeof ind === "string" && ind) industrySet.add(ind);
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
        previewMode,
        page: filters.page,
        limit: filters.limit,
        total,
        totalPages: total === 0 ? 0 : Math.ceil(total / filters.limit),
      },
    },
  );
});
