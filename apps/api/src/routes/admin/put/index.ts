import { Hono } from "hono";
import type { WorkerBindings } from "../../../env";
import { adminCmsPutRoute } from "./cms";

export const adminPutRoutes = new Hono<{ Bindings: WorkerBindings }>();

adminPutRoutes.route("/", adminCmsPutRoute);
