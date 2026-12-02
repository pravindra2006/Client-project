import { Hono } from "hono";
import { cmsMutationSchema } from "@devashish/shared";
import type { WorkerBindings } from "../../../env";
import type { Prisma } from "../../../generated/prisma/client";
import { requireApiAdmin } from "../../../lib/auth";
import {
  getClientIp,
  jsonError,
  jsonSuccess,
  recordAdminActivity,
} from "../../../lib/http";

export const adminCmsPutRoute = new Hono<{ Bindings: WorkerBindings }>();

adminCmsPutRoute.put("/cms", async (c) => {
  const auth = await requireApiAdmin(c, "/api/admin/cms");
  if (!auth.ok) return auth.response;

  const parsed = cmsMutationSchema.safeParse(
    await c.req.json().catch(() => null),
  );
  if (!parsed.success) {
    return jsonError(
      c,
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Invalid CMS payload.",
      400,
    );
  }

  const prisma = auth.ctx.prisma;
  const ipAddress = getClientIp(c);
  const p = parsed.data;

  switch (p.entity) {
    case "site_setting": {
      const data = await prisma.siteSetting.upsert({
        where: { key: p.key },
        update: {
          groupName: p.groupName,
          valueJson: p.valueJson as Prisma.InputJsonValue,
          updatedBy: auth.ctx.user.id,
        },
        create: {
          key: p.key,
          groupName: p.groupName,
          valueJson: p.valueJson as Prisma.InputJsonValue,
          updatedBy: auth.ctx.user.id,
        },
      });
      await recordAdminActivity(prisma, {
        actorId: auth.ctx.user.id,
        action: "UPSERT_SITE_SETTING",
        entityType: "site_settings",
        entityId: data.id,
        diffJson: { key: p.key },
        ipAddress,
      });
      return jsonSuccess(c, data);
    }

    case "homepage_section": {
      const data = await prisma.homepageSection.upsert({
        where: { sectionKey: p.sectionKey },
        update: {
          title: p.title,
          contentJson: p.contentJson as Prisma.InputJsonValue,
          sortOrder: p.sortOrder,
          isVisible: p.isVisible,
        },
        create: {
          sectionKey: p.sectionKey,
          title: p.title,
          contentJson: p.contentJson as Prisma.InputJsonValue,
          sortOrder: p.sortOrder,
          isVisible: p.isVisible,
        },
      });
      await recordAdminActivity(prisma, {
        actorId: auth.ctx.user.id,
        action: "UPSERT_HOMEPAGE_SECTION",
        entityType: "homepage_sections",
        entityId: data.id,
        ipAddress,
      });
      return jsonSuccess(c, data);
    }

    case "reorder_sections": {
      await prisma.$transaction(
        p.orderedIds.map((id, idx) =>
          prisma.homepageSection.update({
            where: { id },
            data: { sortOrder: idx + 1 },
          }),
        ),
      );
      await recordAdminActivity(prisma, {
        actorId: auth.ctx.user.id,
        action: "REORDER_HOMEPAGE_SECTIONS",
        entityType: "homepage_sections",
        diffJson: { count: p.orderedIds.length },
        ipAddress,
      });
      return jsonSuccess(c, { reordered: true });
    }

    case "navigation_item": {
      const payload = {
        vertical: p.vertical,
        label: p.label,
        href: p.href,
        sortOrder: p.sortOrder,
        isVisible: p.isVisible,
        openInNewTab: p.openInNewTab,
      };
      const data = p.id
        ? await prisma.navigationItem.update({
            where: { id: p.id },
            data: payload,
          })
        : await prisma.navigationItem.create({ data: payload });
      await recordAdminActivity(prisma, {
        actorId: auth.ctx.user.id,
        action: p.id ? "UPDATE_NAVIGATION_ITEM" : "CREATE_NAVIGATION_ITEM",
        entityType: "navigation_items",
        entityId: data.id,
        ipAddress,
      });
      return jsonSuccess(c, data);
    }

    case "cms_page": {
      const data = await prisma.cmsPage.upsert({
        where: { slug: p.slug },
        update: {
          vertical: p.vertical,
          title: p.title,
          contentJson: p.contentJson as Prisma.InputJsonValue,
          seoTitle: p.seoTitle ?? null,
          seoDescription: p.seoDescription ?? null,
          isPublished: p.isPublished,
        },
        create: {
          slug: p.slug,
          vertical: p.vertical,
          title: p.title,
          contentJson: p.contentJson as Prisma.InputJsonValue,
          seoTitle: p.seoTitle ?? null,
          seoDescription: p.seoDescription ?? null,
          isPublished: p.isPublished,
        },
      });
      await recordAdminActivity(prisma, {
        actorId: auth.ctx.user.id,
        action: "UPSERT_CMS_PAGE",
        entityType: "cms_pages",
        entityId: data.id,
        diffJson: { slug: p.slug },
        ipAddress,
      });
      return jsonSuccess(c, data);
    }

    case "testimonial": {
      const payload = {
        clientName: p.clientName,
        companyName: p.companyName,
        location: p.location ?? null,
        quote: p.quote,
        rating: p.rating,
        isVisible: p.isVisible,
      };
      const data = p.id
        ? await prisma.testimonial.update({
            where: { id: p.id },
            data: payload,
          })
        : await prisma.testimonial.create({ data: payload });
      await recordAdminActivity(prisma, {
        actorId: auth.ctx.user.id,
        action: p.id ? "UPDATE_TESTIMONIAL" : "CREATE_TESTIMONIAL",
        entityType: "testimonials",
        entityId: data.id,
        ipAddress,
      });
      return jsonSuccess(c, data);
    }

    case "gallery_item": {
      const payload = {
        title: p.title,
        caption: p.caption ?? null,
        altText: p.altText,
        mediaUrl: p.mediaUrl,
        mediaType: p.mediaType,
        category: p.category,
        sortOrder: p.sortOrder,
        isVisible: p.isVisible,
      };
      const data = p.id
        ? await prisma.galleryItem.update({
            where: { id: p.id },
            data: payload,
          })
        : await prisma.galleryItem.create({ data: payload });
      await recordAdminActivity(prisma, {
        actorId: auth.ctx.user.id,
        action: p.id ? "UPDATE_GALLERY_ITEM" : "CREATE_GALLERY_ITEM",
        entityType: "gallery_items",
        entityId: data.id,
        ipAddress,
      });
      return jsonSuccess(c, data);
    }
  }
});
