import { Hono } from "hono";
import type { WorkerBindings } from "../../env";
import { adminDeleteRoutes } from "./delete";
import { adminGetRoutes } from "./get";
import { adminPatchRoutes } from "./patch";
import { adminPostRoutes } from "./post";
import { adminPutRoutes } from "./put";

export const adminRoutes = new Hono<{ Bindings: WorkerBindings }>();

adminRoutes.route("/", adminGetRoutes);
adminRoutes.route("/", adminPostRoutes);
adminRoutes.route("/", adminPutRoutes);
adminRoutes.route("/", adminPatchRoutes);
adminRoutes.route("/", adminDeleteRoutes);
