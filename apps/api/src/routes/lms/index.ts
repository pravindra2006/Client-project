import { Hono } from "hono";
import type { WorkerBindings } from "../../env";
import { lmsGetRoutes } from "./get";
import { lmsPostRoutes } from "./post";

export const lmsRoutes = new Hono<{ Bindings: WorkerBindings }>();

lmsRoutes.route("/", lmsGetRoutes);
lmsRoutes.route("/", lmsPostRoutes);
