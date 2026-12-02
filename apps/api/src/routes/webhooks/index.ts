import { Hono } from "hono";
import type { WorkerBindings } from "../../env";
import { webhooksPostRoutes } from "./post";

export const webhooksRoutes = new Hono<{ Bindings: WorkerBindings }>();

webhooksRoutes.route("/", webhooksPostRoutes);
