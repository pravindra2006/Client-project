import { Hono } from "hono";
import type { WorkerBindings } from "../env";
import { getDbClientFromEnv } from "../lib/guards";

export const seoRoutes = new Hono<{ Bindings: WorkerBindings }>();

seoRoutes.get("/robots.txt", (c) => {
  const siteUrl = (
    c.env.APP_URL ?? "https://devashishperfumeryhouse.com"
  ).replace(/\/$/, "");

  const body = [
    "User-agent: *",
    "Allow: /",
    "Allow: /about",
    "Allow: /products",
    "Allow: /industries",
    "Allow: /manufacturing",
    "Allow: /gallery",
    "Allow: /contact",
    "Allow: /enquiry",
    "Allow: /consultancy",
    "Allow: /consultancy/packages",
    "Disallow: /admin",
    "Disallow: /admin/",
    "Disallow: /consultancy/dashboard",
    "Disallow: /consultancy/dashboard/",
    "Disallow: /api/",
    `Sitemap: ${siteUrl}/sitemap.xml`,
    "",
  ].join("\n");

  return c.text(body, 200, { "Content-Type": "text/plain; charset=utf-8" });
});

seoRoutes.get("/sitemap.xml", async (c) => {
  const siteUrl = (
    c.env.APP_URL ?? "https://devashishperfumeryhouse.com"
  ).replace(/\/$/, "");

  const staticPaths = [
    "",
    "/about",
    "/products",
    "/industries",
    "/manufacturing",
    "/gallery",
    "/contact",
    "/enquiry",
    "/consultancy",
    "/consultancy/packages",
  ];

  const prisma = getDbClientFromEnv(c.env);
  let productPaths: string[] = [];
  if (prisma) {
    try {
      const products = await prisma.product.findMany({
        where: { status: "published" },
        select: { slug: true },
      });
      productPaths = products.map((p) => `/products/${p.slug}`);
    } catch {
      productPaths = [];
    }
  }

  const urls = [...staticPaths, ...productPaths]
    .map(
      (p) =>
        `<url><loc>${siteUrl}${p}</loc><changefreq>weekly</changefreq></url>`,
    )
    .join("");

  const xml = `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`;

  return c.text(xml, 200, { "Content-Type": "application/xml; charset=utf-8" });
});
