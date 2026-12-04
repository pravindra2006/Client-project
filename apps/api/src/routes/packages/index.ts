import { Hono } from "hono";
import type { WorkerBindings } from "../../env";
import { packagesGetRoutes } from "./get";
import { packagesPostRoutes } from "./post";

export const packagesRoutes = new Hono<{ Bindings: WorkerBindings }>();

packagesRoutes.route("/", packagesGetRoutes);
packagesRoutes.route("/", packagesPostRoutes);
