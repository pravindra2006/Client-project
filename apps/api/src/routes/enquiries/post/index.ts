import { Hono } from "hono";
import type { WorkerBindings } from "../../../env";
import { enquiriesPostCreateRoutes } from "./create";

export const enquiriesPostRoutes = new Hono<{ Bindings: WorkerBindings }>();

enquiriesPostRoutes.route("/", enquiriesPostCreateRoutes);
