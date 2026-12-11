import { Hono } from "hono";
import type { WorkerBindings } from "../../../env";
import { getDbClientFromEnv } from "../../../lib/auth";

export const seoGetSitemapRoutes = new Hono<{ Bindings: WorkerBindings }>();

seoGetSitemapRoutes.get("/sitemap.xml", async (c) => {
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
  const lastModified = new Map<string, string>();
  if (prisma) {
    try {
      const products = await prisma.product.findMany({
        where: { status: "published" },
        select: { slug: true, updatedAt: true },
      });
      productPaths = products.map((p) => `/products/${p.slug}`);
      for (const p of products) {
        lastModified.set(
          `/products/${p.slug}`,
          p.updatedAt.toISOString().slice(0, 10),
        );
      }
    } catch {
      productPaths = [];
    }
  }

  const urls = [...staticPaths, ...productPaths]
    .map(
      (p) =>
        `<url><loc>${siteUrl}${p}</loc>${lastModified.has(p) ? `<lastmod>${lastModified.get(p)}</lastmod>` : ""}</url>`,
    )
    .join("");

  const xml = `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`;

  return c.text(xml, 200, { "Content-Type": "application/xml; charset=utf-8" });
});
