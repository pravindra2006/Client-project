import { Hono } from "hono";
import type { WorkerBindings } from "../../../env";

export const seoGetRobotsRoutes = new Hono<{ Bindings: WorkerBindings }>();

seoGetRobotsRoutes.get("/robots.txt", (c) => {
  const siteUrl = (
    c.env.APP_URL ?? "https://devashishperfumeryhouse.com"
  ).replace(/\/$/, "");

  // Account and auth pages are not disallowed here on purpose: they carry a
  // `noindex` robots meta tag, which crawlers can only see if allowed to fetch.
  const body = [
    "User-agent: *",
    "Disallow: /admin",
    "Disallow: /consultancy/dashboard",
    "Disallow: /api/",
    "",
    `Sitemap: ${siteUrl}/sitemap.xml`,
    "",
  ].join("\n");

  return c.text(body, 200, { "Content-Type": "text/plain; charset=utf-8" });
});
