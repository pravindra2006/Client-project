import { Hono } from "hono";
import type { WorkerBindings } from "../../../env";
import { packagesGetListRoutes } from "./list";

export const packagesGetRoutes = new Hono<{ Bindings: WorkerBindings }>();

packagesGetRoutes.route("/", packagesGetListRoutes);
