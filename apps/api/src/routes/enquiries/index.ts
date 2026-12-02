import { Hono } from "hono";
import type { WorkerBindings } from "../../env";
import { enquiriesPostRoutes } from "./post";

export const enquiriesRoutes = new Hono<{ Bindings: WorkerBindings }>();

enquiriesRoutes.route("/", enquiriesPostRoutes);
