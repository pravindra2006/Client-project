import { Hono } from "hono";
import type { WorkerBindings } from "../../env";
import { seoGetRoutes } from "./get";

export const seoRoutes = new Hono<{ Bindings: WorkerBindings }>();

seoRoutes.route("/", seoGetRoutes);
