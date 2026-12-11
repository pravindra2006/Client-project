import { Hono } from "hono";
import { parseCsvRecords, productMutationSchema } from "@devashish/shared";
import type { WorkerBindings } from "../../../env";
import type { Prisma } from "../../../generated/prisma/client";
import { requireApiAdmin } from "../../../lib/auth";
import {
  getClientIp,
  isValidUuid,
  jsonError,
  jsonSuccess,
  recordAdminActivity,
} from "../../../lib/http";

export const adminProductsPostRoute = new Hono<{ Bindings: WorkerBindings }>();

adminProductsPostRoute.post("/products", async (c) => {
  const auth = await requireApiAdmin(c, "/api/admin/products");
  if (!auth.ok) return auth.response;

  const parsed = productMutationSchema.safeParse(
    await c.req.json().catch(() => null),
  );
  if (!parsed.success) {
    return jsonError(
      c,
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Invalid product payload.",
      400,
    );
  }

  const prisma = auth.ctx.prisma;
  const ipAddress = getClientIp(c);
  const p = parsed.data;

  if (p.entity === "category") {
    const cat = await prisma.category.upsert({
      where: { slug: p.slug },
      update: {
        name: p.name,
        description: p.description ?? null,
        ...(p.imageUrl !== undefined ? { imageUrl: p.imageUrl } : {}),
        sortOrder: p.sortOrder,
        isActive: p.isActive,
      },
      create: {
        name: p.name,
        slug: p.slug,
        description: p.description ?? null,
        imageUrl: p.imageUrl ?? null,
        sortOrder: p.sortOrder,
        isActive: p.isActive,
      },
    });
    await recordAdminActivity(prisma, {
      actorId: auth.ctx.user.id,
      action: "UPSERT_CATEGORY",
      entityType: "categories",
      entityId: cat.id,
      ipAddress,
    });
    return jsonSuccess(c, cat, { status: 201 });
  }

  if (p.entity === "bulk_import") {
    const records = parseCsvRecords(p.csvText).filter(
      (r) => r.sku && r.name && r.slug && isValidUuid(r.category_id),
    );
    if (records.length === 0) {
      return jsonError(
        c,
        "INVALID_CSV",
        "No valid product rows found (require sku, name, slug, and UUID category_id).",
        400,
      );
    }

    // Not atomic on D1 (Prisma transactions are ignored there), but each row is
    // an idempotent upsert by SKU, so re-running a failed import is safe.
    {
      for (const r of records) {
        const parsedPrice =
          r.price_inr !== undefined && r.price_inr !== ""
            ? Number(r.price_inr)
            : null;
        const validPrice =
          parsedPrice !== null &&
          Number.isFinite(parsedPrice) &&
          parsedPrice >= 0
            ? parsedPrice
            : null;
        const industries = r.industries
          ? r.industries
              .split("|")
              .map((s) => s.trim())
              .filter(Boolean)
          : [];
        const status =
          r.status === "published" || r.status === "archived"
            ? r.status
            : "draft";
        const fields = {
          name: r.name!,
          slug: r.slug!,
          categoryId: r.category_id!,
          fragranceFamily: r.fragrance_family ?? "",
          industries,
          moq: r.moq ?? "",
          ...(validPrice !== null ? { priceInr: validPrice } : {}),
          ...(r.show_price !== undefined && r.show_price !== ""
            ? { showPrice: r.show_price.toLowerCase() === "true" }
            : {}),
          ...(r.is_featured !== undefined && r.is_featured !== ""
            ? { isFeatured: r.is_featured.toLowerCase() === "true" }
            : {}),
          status,
        } as const;

        await prisma.product.upsert({
          where: { sku: r.sku! },
          update: fields,
          create: { sku: r.sku!, ...fields },
        });
      }
    }

    await recordAdminActivity(prisma, {
      actorId: auth.ctx.user.id,
      action: "BULK_IMPORT_PRODUCTS",
      entityType: "products",
      diffJson: { importedCount: records.length },
      ipAddress,
    });

    return jsonSuccess(c, { importedCount: records.length }, { status: 201 });
  }

  const prod = await prisma.product.upsert({
    where: { sku: p.sku },
    update: {
      categoryId: p.categoryId,
      name: p.name,
      slug: p.slug,
      fragranceFamily: p.fragranceFamily,
      industries: p.industries,
      shortDescription: p.shortDescription ?? null,
      description: p.description ?? null,
      moq: p.moq,
      packagingSizes: p.packagingSizes,
      ...(p.specificationsJson
        ? { specificationsJson: p.specificationsJson as Prisma.InputJsonValue }
        : {}),
      ...(p.imagesJson
        ? { imagesJson: p.imagesJson as Prisma.InputJsonValue }
        : {}),
      priceInr: p.priceInr ?? null,
      showPrice: p.showPrice,
      isFeatured: p.isFeatured,
      status: p.status,
    },
    create: {
      categoryId: p.categoryId,
      name: p.name,
      slug: p.slug,
      sku: p.sku,
      fragranceFamily: p.fragranceFamily,
      industries: p.industries,
      shortDescription: p.shortDescription ?? null,
      description: p.description ?? null,
      moq: p.moq,
      packagingSizes: p.packagingSizes,
      specificationsJson: (p.specificationsJson ?? {}) as Prisma.InputJsonValue,
      imagesJson: (p.imagesJson ?? []) as Prisma.InputJsonValue,
      priceInr: p.priceInr ?? null,
      showPrice: p.showPrice,
      isFeatured: p.isFeatured,
      status: p.status,
    },
  });

  await recordAdminActivity(prisma, {
    actorId: auth.ctx.user.id,
    action: "UPSERT_PRODUCT",
    entityType: "products",
    entityId: prod.id,
    diffJson: { sku: prod.sku, status: prod.status },
    ipAddress,
  });

  return jsonSuccess(c, prod, { status: 201 });
});
