import { Hono } from "hono";
import type { WorkerBindings } from "../../env";
import { cmsGetRoutes } from "./get";

export const cmsRoutes = new Hono<{ Bindings: WorkerBindings }>();

cmsRoutes.route("/", cmsGetRoutes);
