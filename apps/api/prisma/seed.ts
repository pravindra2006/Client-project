import {
  DEFAULT_CONSULTANCY_CONFIG,
  FULL_VENDOR_DIRECTORY,
  OFFICIAL_CATEGORIES,
  OFFICIAL_COMPANY_IDENTITY,
  OFFICIAL_RATE_LIST_PRODUCTS,
  PREVIEW_CMS_PAGES,
  PREVIEW_GALLERY,
  PREVIEW_NAV,
  PREVIEW_SECTIONS,
  PREVIEW_TESTIMONIALS,
  SUBSCRIPTION_PACKAGES,
} from "../src/lib/catalog";
import { deterministicUuid } from "../src/lib/security/crypto";

function sqlValue(value: unknown): string {
  if (value === null || value === undefined) {
    return "NULL";
  }
  if (typeof value === "boolean") {
    return value ? "1" : "0";
  }
  if (typeof value === "number") {
    return Number.isFinite(value) ? String(value) : "NULL";
  }
  if (value instanceof Date) {
    return `'${value.toISOString()}'`;
  }
  const text = typeof value === "string" ? value : JSON.stringify(value);
  return `'${text.replace(/'/g, "''")}'`;
}

function insertIgnore(
  table: string,
  columns: string[],
  values: unknown[],
): string {
  const cols = columns.map((c) => `"${c}"`).join(", ");
  const vals = values.map(sqlValue).join(", ");
  return `INSERT OR IGNORE INTO "${table}" (${cols}) VALUES (${vals});`;
}

function buildD1SeedSql(): string {
  const now = new Date().toISOString();
  const lines: string[] = [
    "-- Auto-generated idempotent Cloudflare D1 seed file",
    "-- Run: pnpm --filter @devashish/api exec wrangler d1 execute devashish-db --remote --file=prisma/seed-d1.sql",
    "",
  ];

  // 1. Site settings
  lines.push(
    insertIgnore(
      "site_settings",
      [
        "id",
        "key",
        "value_json",
        "group_name",
        "updated_by",
        "created_at",
        "updated_at",
      ],
      [
        deterministicUuid("setting:company_identity"),
        "company_identity",
        OFFICIAL_COMPANY_IDENTITY,
        "identity",
        null,
        now,
        now,
      ],
    ),
    insertIgnore(
      "site_settings",
      [
        "id",
        "key",
        "value_json",
        "group_name",
        "updated_by",
        "created_at",
        "updated_at",
      ],
      [
        deterministicUuid("setting:consultancy_config"),
        "consultancy_config",
        DEFAULT_CONSULTANCY_CONFIG,
        "consultancy",
        null,
        now,
        now,
      ],
    ),
  );

  // 2. Homepage sections
  for (const s of PREVIEW_SECTIONS) {
    lines.push(
      insertIgnore(
        "homepage_sections",
        [
          "id",
          "section_key",
          "title",
          "content_json",
          "sort_order",
          "is_visible",
          "created_at",
          "updated_at",
        ],
        [
          deterministicUuid(`sec:${s.sectionKey}`),
          s.sectionKey,
          s.title,
          s.contentJson,
          s.sortOrder,
          s.isVisible,
          now,
          now,
        ],
      ),
    );
  }

  // 3. Navigation items
  for (const nav of PREVIEW_NAV) {
    lines.push(
      insertIgnore(
        "navigation_items",
        [
          "id",
          "vertical",
          "parent_id",
          "label",
          "href",
          "sort_order",
          "is_visible",
          "open_in_new_tab",
          "created_at",
          "updated_at",
        ],
        [
          deterministicUuid(`nav:${nav.id}`),
          nav.vertical,
          null,
          nav.label,
          nav.href,
          nav.sortOrder,
          nav.isVisible,
          nav.openInNewTab,
          now,
          now,
        ],
      ),
    );
  }

  // 4. CMS pages
  for (const [slug, page] of Object.entries(PREVIEW_CMS_PAGES)) {
    lines.push(
      insertIgnore(
        "cms_pages",
        [
          "id",
          "slug",
          "vertical",
          "title",
          "content_json",
          "seo_title",
          "seo_description",
          "og_image_url",
          "is_published",
          "created_at",
          "updated_at",
        ],
        [
          deterministicUuid(`page:${slug}`),
          slug,
          "main",
          page.title,
          page.contentJson,
          page.title,
          null,
          null,
          true,
          now,
          now,
        ],
      ),
    );
  }

  // 5. Testimonials & Gallery
  for (const t of PREVIEW_TESTIMONIALS) {
    lines.push(
      insertIgnore(
        "testimonials",
        [
          "id",
          "client_name",
          "company_name",
          "location",
          "quote",
          "rating",
          "is_verified",
          "sort_order",
          "is_visible",
          "created_at",
          "updated_at",
        ],
        [
          deterministicUuid(`test:${t.id}`),
          t.clientName,
          t.companyName,
          t.location ?? null,
          t.quote,
          t.rating,
          t.isVerified,
          t.sortOrder,
          t.isVisible,
          now,
          now,
        ],
      ),
    );
  }

  for (const g of PREVIEW_GALLERY) {
    lines.push(
      insertIgnore(
        "gallery_items",
        [
          "id",
          "title",
          "caption",
          "alt_text",
          "media_url",
          "media_type",
          "category",
          "sort_order",
          "is_visible",
          "created_at",
          "updated_at",
        ],
        [
          deterministicUuid(`gal:${g.id}`),
          g.title,
          g.caption ?? null,
          g.altText,
          g.mediaUrl,
          g.mediaType,
          g.category,
          g.sortOrder,
          g.isVisible,
          now,
          now,
        ],
      ),
    );
  }

  // 6. Categories & 107 Rate-List Products
  const categoryUuidByOldId = new Map<string, string>();
  for (const c of OFFICIAL_CATEGORIES) {
    const id = deterministicUuid(`cat:${c.id}`);
    categoryUuidByOldId.set(c.id, id);
    lines.push(
      insertIgnore(
        "categories",
        [
          "id",
          "parent_id",
          "name",
          "slug",
          "description",
          "image_url",
          "alt_text",
          "sort_order",
          "is_active",
          "created_at",
          "updated_at",
        ],
        [
          id,
          null,
          c.name,
          c.slug,
          c.description ?? null,
          c.imageUrl ?? null,
          c.altText,
          c.sortOrder,
          c.isActive,
          now,
          now,
        ],
      ),
    );
  }

  for (const p of OFFICIAL_RATE_LIST_PRODUCTS) {
    const categoryId =
      categoryUuidByOldId.get(p.categoryId) ??
      deterministicUuid(`cat:${p.categoryId}`);
    lines.push(
      insertIgnore(
        "products",
        [
          "id",
          "category_id",
          "name",
          "slug",
          "sku",
          "fragrance_family",
          "industries",
          "short_description",
          "description",
          "moq",
          "packaging_sizes",
          "specifications_json",
          "images_json",
          "price_inr",
          "show_price",
          "is_featured",
          "status",
          "created_at",
          "updated_at",
        ],
        [
          deterministicUuid(`prod:${p.sku}`),
          categoryId,
          p.name,
          p.slug,
          p.sku,
          p.fragranceFamily,
          p.industries,
          p.shortDescription ?? null,
          p.description ?? null,
          p.moq,
          p.packagingSizes,
          p.specificationsJson,
          p.imagesJson,
          p.priceInr ?? null,
          p.showPrice,
          p.isFeatured,
          p.status,
          now,
          now,
        ],
      ),
    );
  }

  // 7. Consultancy Modules, Lessons & Subscription Packages
  const modules = [
    {
      moduleNumber: 1,
      title: "Business Foundation",
      summary:
        "Legal registration (Udyam, GST), capital planning, unit economics, plant layout.",
    },
    {
      moduleNumber: 2,
      title: "Raw Materials",
      summary:
        "Bamboo sticks, charcoal/jiggit/wood powder, premix ratios, quality testing.",
    },
    {
      moduleNumber: 3,
      title: "Machinery & Manufacturing",
      summary:
        "Automatic/semi-automatic machine selection, drying, dipping, maintenance.",
    },
    {
      moduleNumber: 4,
      title: "Perfume & Fragrance",
      summary:
        "DEP dilution ratios, fragrance families, retention testing, blending basics.",
    },
    {
      moduleNumber: 5,
      title: "Packaging & Branding",
      summary:
        "Pouch/box design, MRP/legal metrology compliance, private-label positioning.",
    },
    {
      moduleNumber: 6,
      title: "Sales & Marketing",
      summary:
        "Distributor network, wholesale margins, B2B/B2C channels, sample kits.",
    },
    {
      moduleNumber: 7,
      title: "Business Growth",
      summary:
        "Scaling production, export readiness, multi-SKU portfolio expansion.",
    },
  ];

  const moduleUuidByKey = new Map<string, string>();
  for (const m of modules) {
    const modId = deterministicUuid(`mod:${m.moduleNumber}`);
    moduleUuidByKey.set(`mod-${m.moduleNumber}`, modId);
    lines.push(
      insertIgnore(
        "modules",
        [
          "id",
          "module_number",
          "title",
          "summary",
          "sort_order",
          "is_published",
          "created_at",
          "updated_at",
        ],
        [
          modId,
          m.moduleNumber,
          m.title,
          m.summary,
          m.moduleNumber,
          true,
          now,
          now,
        ],
      ),
    );

    lines.push(
      insertIgnore(
        "lessons",
        [
          "id",
          "module_id",
          "title",
          "duration_minutes",
          "video_path",
          "content_md",
          "sort_order",
          "is_published",
          "created_at",
          "updated_at",
        ],
        [
          deterministicUuid(`lesson:${m.moduleNumber}:1`),
          modId,
          `${m.title} — Field Playbook & Checklist`,
          24,
          null,
          `### ${m.title}\n\n${m.summary}\n\nUse the verified supplier directory alongside this module to finalize vendor quotes, MOQ negotiations, and QC checkpoints.`,
          1,
          true,
          now,
          now,
        ],
      ),
    );
  }

  for (const pkg of SUBSCRIPTION_PACKAGES) {
    const pkgId = deterministicUuid(`pkg:${pkg.slug}`);
    lines.push(
      insertIgnore(
        "packages",
        [
          "id",
          "name",
          "slug",
          "tagline",
          "price_inr",
          "validity_days",
          "features_json",
          "consultation_credits",
          "live_class_quota",
          "sort_order",
          "is_featured",
          "is_active",
          "created_at",
          "updated_at",
        ],
        [
          pkgId,
          pkg.name,
          pkg.slug,
          pkg.tagline ?? null,
          pkg.priceInr,
          pkg.validityDays ?? null,
          pkg.featuresJson,
          pkg.consultationCredits,
          pkg.liveClassQuota,
          pkg.sortOrder,
          pkg.isFeatured,
          pkg.isActive,
          now,
          now,
        ],
      ),
    );

    for (const modKey of pkg.moduleIds ?? []) {
      const modId = moduleUuidByKey.get(modKey);
      if (modId) {
        lines.push(
          insertIgnore(
            "package_modules",
            ["package_id", "module_id", "created_at"],
            [pkgId, modId, now],
          ),
        );
      }
    }
  }

  // 8. Verified Vendor Directory
  for (const v of FULL_VENDOR_DIRECTORY) {
    lines.push(
      insertIgnore(
        "supplier_resources",
        [
          "id",
          "module_id",
          "supplier_name",
          "category",
          "city",
          "state",
          "contact_person",
          "phone",
          "whatsapp_number",
          "email",
          "instagram_handle",
          "youtube_handle",
          "website_url",
          "supply_specialty",
          "moq_notes",
          "rating",
          "is_verified",
          "is_active",
          "created_at",
          "updated_at",
        ],
        [
          deterministicUuid(`ven:${v.id}`),
          null,
          v.supplierName,
          v.category,
          v.city ?? null,
          v.state ?? null,
          v.contactPerson ?? null,
          v.phone ?? null,
          v.whatsappNumber ?? null,
          v.email ?? null,
          v.instagramHandle ?? null,
          v.youtubeHandle ?? null,
          v.websiteUrl ?? null,
          v.supplySpecialty ?? null,
          v.moqNotes ?? null,
          v.rating ?? 4.8,
          v.isVerified,
          true,
          now,
          now,
        ],
      ),
    );
  }

  lines.push("");
  return lines.join("\n");
}

console.log(buildD1SeedSql());
