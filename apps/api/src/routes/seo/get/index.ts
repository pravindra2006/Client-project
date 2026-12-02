import { Hono } from "hono";
import type { WorkerBindings } from "../../../env";
import { seoGetRobotsRoutes } from "./robots";
import { seoGetSitemapRoutes } from "./sitemap";

export const seoGetRoutes = new Hono<{ Bindings: WorkerBindings }>();

seoGetRoutes.route("/", seoGetRobotsRoutes);
seoGetRoutes.route("/", seoGetSitemapRoutes);
