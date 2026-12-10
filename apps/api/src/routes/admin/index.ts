import { Hono } from "hono";
import type { WorkerBindings } from "../../env";
import { adminCouponsRoutes } from "./coupons";
import { adminDeleteRoutes } from "./delete";
import { adminGetRoutes } from "./get";
import { adminPatchRoutes } from "./patch";
import { adminPostRoutes } from "./post";
import { adminPutRoutes } from "./put";
import { adminStudioRoutes } from "./studio";

export const adminRoutes = new Hono<{ Bindings: WorkerBindings }>();

adminRoutes.route("/", adminCouponsRoutes);
adminRoutes.route("/", adminGetRoutes);
adminRoutes.route("/", adminPostRoutes);
adminRoutes.route("/", adminPutRoutes);
adminRoutes.route("/", adminPatchRoutes);
adminRoutes.route("/", adminDeleteRoutes);
adminRoutes.route("/studio", adminStudioRoutes);
