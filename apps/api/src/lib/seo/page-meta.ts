import type { CompanyIdentitySettings, PageMeta } from "@devashish/shared";

export type { PageMeta };
export { injectPageMeta, renderHeadTags } from "@devashish/shared";
import { OFFICIAL_COMPANY_IDENTITY } from "../../data/rate-list";
import type { DbClient } from "../../db/prisma";
import type { WorkerBindings } from "../../env";

/**
 * Server-side page metadata for the SPA. The Worker (and the Pages middleware)
 * inject this into index.html so every URL has its own title, description,
 * canonical URL, Open Graph tags, structured data and a correct HTTP status,
 * even for crawlers and link-preview bots that do not run JavaScript.
 *
 * Only facts that already exist in the site's own data are used.
 */

const BRAND = "Devashish Perfumery House";
const DEFAULT_DESCRIPTION =
  "Manufacturer of industrial fragrance compounds and attars for agarbatti, dhoop, soap, phenyl, room freshener and home-care products. Official rate list with Excl. & Incl. GST prices. Indore, Madhya Pradesh.";
const DEFAULT_OG_IMAGE = "/images/hero-lab.webp";

const NOINDEX_PREFIXES = [
  "/admin",
  "/consultancy/dashboard",
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
  "/consultancy/login",
  "/consultancy/register",
  "/consultancy/forgot-password",
  "/consultancy/reset-password",
];

const STATIC_PAGES: Record<string, { title: string; description: string }> = {
  "/": {
    title: `${BRAND} — Industrial Fragrance Manufacturer, Indore`,
    description: DEFAULT_DESCRIPTION,
  },
  "/products": {
    title: `Industrial Fragrance Rate List — Perfumes & Attars | ${BRAND}`,
    description:
      "Wholesale rate list of industrial perfume compounds and attars for agarbatti, dhoop, soap, phenyl and home-care manufacturing. Prices per Kg, excluding and including GST.",
  },
  "/contact": {
    title: `Contact Us — ${BRAND}, Indore`,
    description:
      "Phone, WhatsApp, email, working hours and factory addresses of Devashish Perfumery House, Indore, Madhya Pradesh.",
  },
  "/enquiry": {
    title: `Request a Bulk Quotation | ${BRAND}`,
    description:
      "Send a bulk fragrance requirement for agarbatti, dhoop, soap, phenyl or home-care manufacturing and receive a quotation from Devashish Perfumery House.",
  },
  "/consultancy": {
    title: `Agarbatti Business Vendor Directory & Consultancy | ${BRAND}`,
    description:
      "Supplier contacts and guidance for starting an agarbatti or fragrance business, from Devashish Perfumery House.",
  },
  "/consultancy/packages": {
    title: `Vendor Directory Plans | ${BRAND}`,
    description:
      "Compare vendor directory and consultancy plans from Devashish Perfumery House.",
  },
};

const CMS_FALLBACK_TITLES: Record<string, string> = {
  "/about": `About Us | ${BRAND}`,
  "/industries": `Industries We Serve | ${BRAND}`,
  "/manufacturing": `Manufacturing & Quality Control | ${BRAND}`,
  "/gallery": `Factory & Product Gallery | ${BRAND}`,
};

export function getSiteUrl(env: WorkerBindings): string {
  return (env.APP_URL || "https://devashishperfumeryhouse.com").replace(
    /\/$/,
    "",
  );
}

function absolute(siteUrl: string, pathOrUrl: string | null | undefined) {
  if (!pathOrUrl) return null;
  if (/^https?:\/\//.test(pathOrUrl)) return pathOrUrl;
  return `${siteUrl}${pathOrUrl.startsWith("/") ? "" : "/"}${pathOrUrl}`;
}

function clip(text: string, max = 160): string {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length <= max ? clean : `${clean.slice(0, max - 1).trimEnd()}…`;
}

async function loadIdentity(
  prisma: DbClient | null,
): Promise<CompanyIdentitySettings> {
  if (!prisma) return OFFICIAL_COMPANY_IDENTITY;
  try {
    const row = await prisma.siteSetting.findUnique({
      where: { key: "company_identity" },
    });
    const value = row?.valueJson;
    if (value && typeof value === "object" && !Array.isArray(value)) {
      return {
        ...OFFICIAL_COMPANY_IDENTITY,
        ...(value as Partial<CompanyIdentitySettings>),
      };
    }
  } catch {
    // fall through to defaults
  }
  return OFFICIAL_COMPANY_IDENTITY;
}

function organizationJsonLd(
  siteUrl: string,
  identity: CompanyIdentitySettings,
): Record<string, unknown> {
  const addresses = [identity.palda_address, identity.machal_address]
    .filter((a): a is string => Boolean(a?.trim()))
    .map((streetAddress) => ({
      "@type": "PostalAddress",
      streetAddress,
      addressRegion: "Madhya Pradesh",
      addressCountry: "IN",
    }));
  return {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    "@id": `${siteUrl}/#organization`,
    name: identity.business_name || BRAND,
    url: siteUrl,
    image: absolute(siteUrl, DEFAULT_OG_IMAGE),
    ...(identity.phone ? { telephone: identity.phone } : {}),
    ...(identity.primary_email ? { email: identity.primary_email } : {}),
    ...(identity.established_year
      ? { foundingDate: String(identity.established_year) }
      : {}),
    ...(addresses.length === 1 ? { address: addresses[0] } : {}),
    ...(addresses.length > 1 ? { address: addresses } : {}),
    areaServed: "IN",
  };
}

function breadcrumb(
  siteUrl: string,
  items: Array<{ name: string; path: string }>,
): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: `${siteUrl}${item.path}`,
    })),
  };
}

function notFound(): PageMeta {
  return {
    status: 404,
    title: `Page not found | ${BRAND}`,
    description: DEFAULT_DESCRIPTION,
    canonical: null,
    robots: "noindex, follow",
    ogType: "website",
    ogImage: null,
    jsonLd: [],
  };
}

/** Normalises "/products/" → "/products"; keeps "/". */
function normalizePath(pathname: string): string {
  const trimmed = pathname.replace(/\/+$/, "");
  return trimmed === "" ? "/" : trimmed;
}

export async function buildPageMeta(
  prisma: DbClient | null,
  env: WorkerBindings,
  rawPath: string,
): Promise<PageMeta> {
  const path = normalizePath(rawPath);
  const siteUrl = getSiteUrl(env);
  const base: Omit<PageMeta, "title" | "description"> = {
    status: 200,
    canonical: `${siteUrl}${path === "/" ? "" : path}`,
    robots: "index, follow",
    ogType: "website",
    ogImage: absolute(siteUrl, DEFAULT_OG_IMAGE),
    jsonLd: [],
  };

  if (NOINDEX_PREFIXES.some((p) => path === p || path.startsWith(`${p}/`))) {
    return {
      ...base,
      canonical: null,
      robots: "noindex, nofollow",
      title: path.startsWith("/admin")
        ? `Admin | ${BRAND}`
        : `Account | ${BRAND}`,
      description: DEFAULT_DESCRIPTION,
    };
  }

  const fixed = STATIC_PAGES[path];
  if (fixed) {
    const meta: PageMeta = { ...base, ...fixed };
    if (path === "/") {
      meta.jsonLd.push(organizationJsonLd(siteUrl, await loadIdentity(prisma)));
    }
    if (path === "/products") {
      meta.jsonLd.push(
        breadcrumb(siteUrl, [
          { name: "Home", path: "" },
          { name: "Rate List", path: "/products" },
        ]),
      );
    }
    return meta;
  }

  if (CMS_FALLBACK_TITLES[path]) {
    const slug = path.slice(1);
    let page: {
      title: string;
      seoTitle: string | null;
      seoDescription: string | null;
      ogImageUrl: string | null;
      isPublished: boolean;
    } | null = null;
    if (prisma) {
      try {
        page = await prisma.cmsPage.findUnique({
          where: { slug },
          select: {
            title: true,
            seoTitle: true,
            seoDescription: true,
            ogImageUrl: true,
            isPublished: true,
          },
        });
      } catch {
        page = null;
      }
    }
    const usable = page?.isPublished ? page : null;
    return {
      ...base,
      title:
        usable?.seoTitle ||
        (usable ? `${usable.title} | ${BRAND}` : CMS_FALLBACK_TITLES[path]!),
      description: clip(usable?.seoDescription || DEFAULT_DESCRIPTION),
      ogImage: absolute(siteUrl, usable?.ogImageUrl) ?? base.ogImage,
    };
  }

  const productMatch = /^\/products\/([a-z0-9-]+)$/i.exec(path);
  if (productMatch) {
    if (!prisma)
      return {
        ...base,
        title: STATIC_PAGES["/products"]!.title,
        description: DEFAULT_DESCRIPTION,
      };
    const product = await prisma.product
      .findFirst({
        where: { slug: productMatch[1]!.toLowerCase(), status: "published" },
      })
      .catch(() => null);
    if (!product) return notFound();

    const images = Array.isArray(product.imagesJson)
      ? (product.imagesJson as Array<{ url?: string }>)
      : [];
    const image = absolute(siteUrl, images[0]?.url) ?? base.ogImage;
    const family = product.fragranceFamily
      ? ` — ${product.fragranceFamily}`
      : "";
    const description = clip(
      product.shortDescription ||
        product.description ||
        `${product.name} industrial fragrance compound from ${BRAND}.`,
    );
    const offer =
      product.showPrice && product.priceInr !== null && product.priceInr > 0
        ? {
            offers: {
              "@type": "Offer",
              priceCurrency: "INR",
              price: Number(product.priceInr).toFixed(2),
              url: `${siteUrl}${path}`,
              seller: { "@id": `${siteUrl}/#organization` },
            },
          }
        : {};
    return {
      ...base,
      title: `${product.name}${family} Fragrance (${product.sku}) | ${BRAND}`,
      description,
      ogType: "product",
      ogImage: image,
      jsonLd: [
        {
          "@context": "https://schema.org",
          "@type": "Product",
          name: product.name,
          sku: product.sku,
          description,
          ...(image ? { image } : {}),
          brand: { "@type": "Brand", name: BRAND },
          ...(product.fragranceFamily
            ? { category: product.fragranceFamily }
            : {}),
          ...offer,
        },
        breadcrumb(siteUrl, [
          { name: "Home", path: "" },
          { name: "Rate List", path: "/products" },
          { name: product.name, path },
        ]),
      ],
    };
  }

  return notFound();
}
