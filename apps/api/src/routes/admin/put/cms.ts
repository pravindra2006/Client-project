import { Hono } from "hono";
import { cmsMutationSchema } from "@devashish/shared";
import type { WorkerBindings } from "../../../env";
import type { Prisma } from "../../../generated/prisma/client";
import { requireApiAdmin } from "../../../lib/auth";
import {
  escapeHtml,
  getClientIp,
  jsonError,
  jsonSuccess,
  recordAdminActivity,
  sendTransactionalEmail,
} from "../../../lib/http";

/**
 * Payment-destination fields shown to buyers who pay in advance. Changing them
 * is a classic invoice-fraud target, so only a super admin may change them and
 * every change is audited and alerted by email.
 */
const PAYMENT_DETAIL_KEYS = [
  "bank_account_name",
  "bank_name",
  "bank_account_number",
  "bank_ifsc",
  "upi_number",
  "upi_apps",
] as const;

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function changedPaymentKeys(before: unknown, after: unknown): string[] {
  const a = asRecord(before);
  const b = asRecord(after);
  return PAYMENT_DETAIL_KEYS.filter(
    (k) => (k in a || k in b) && JSON.stringify(a[k]) !== JSON.stringify(b[k]),
  );
}

function maskValue(value: unknown): string {
  const text = value == null ? "(empty)" : String(value);
  return text.length <= 4 ? text : `••••${text.slice(-4)}`;
}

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
      const existing = await prisma.siteSetting.findUnique({
        where: { key: p.key },
      });
      const paymentKeysChanged = changedPaymentKeys(
        existing?.valueJson,
        p.valueJson,
      );
      if (
        paymentKeysChanged.length > 0 &&
        auth.ctx.user.role !== "super_admin"
      ) {
        await recordAdminActivity(prisma, {
          actorId: auth.ctx.user.id,
          action: "BLOCKED_PAYMENT_DETAILS_CHANGE",
          entityType: "site_settings",
          entityId: existing?.id ?? null,
          diffJson: { key: p.key, fields: paymentKeysChanged },
          ipAddress,
        });
        return jsonError(
          c,
          "SUPER_ADMIN_REQUIRED",
          "Only a Super Admin can change bank or UPI payment details.",
          403,
        );
      }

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

      if (paymentKeysChanged.length > 0) {
        const before = asRecord(existing?.valueJson);
        const after = asRecord(p.valueJson);
        const changes = paymentKeysChanged.map((k) => ({
          field: k,
          from: maskValue(before[k]),
          to: maskValue(after[k]),
        }));
        await recordAdminActivity(prisma, {
          actorId: auth.ctx.user.id,
          action: "PAYMENT_DETAILS_CHANGED",
          entityType: "site_settings",
          entityId: data.id,
          diffJson: { key: p.key, changes },
          ipAddress,
        });
        const alertTo = c.env.SECURITY_ALERT_EMAIL || c.env.ADMIN_ALERT_EMAIL;
        if (alertTo) {
          await sendTransactionalEmail(c.env, {
            to: alertTo,
            subject: "[Security] Bank / UPI payment details were changed",
            html: `<p>The payment details shown to buyers were changed by <strong>${escapeHtml(auth.ctx.user.email)}</strong> from IP ${escapeHtml(ipAddress)}.</p><ul>${changes
              .map(
                (ch) =>
                  `<li>${escapeHtml(ch.field)}: ${escapeHtml(ch.from)} → ${escapeHtml(ch.to)}</li>`,
              )
              .join(
                "",
              )}</ul><p>If you did not expect this change, sign in to the admin panel immediately and review the activity log.</p>`,
          });
        } else {
          console.warn(
            "[Security] Payment details changed but no SECURITY_ALERT_EMAIL / ADMIN_ALERT_EMAIL is configured.",
          );
        }
      }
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
