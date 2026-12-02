import { Hono } from "hono";
import type { WorkerBindings } from "../../../env";

export const seoGetRobotsRoutes = new Hono<{ Bindings: WorkerBindings }>();

seoGetRobotsRoutes.get("/robots.txt", (c) => {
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
