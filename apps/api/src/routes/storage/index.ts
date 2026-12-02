import { Hono } from "hono";
import type { WorkerBindings } from "../../env";
import { storageGetRoutes } from "./get";

export const storageRoutes = new Hono<{ Bindings: WorkerBindings }>();

storageRoutes.route("/", storageGetRoutes);
