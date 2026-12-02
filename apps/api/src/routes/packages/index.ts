import { Hono } from "hono";
import type { WorkerBindings } from "../../env";
import { packagesGetRoutes } from "./get";

export const packagesRoutes = new Hono<{ Bindings: WorkerBindings }>();

packagesRoutes.route("/", packagesGetRoutes);
