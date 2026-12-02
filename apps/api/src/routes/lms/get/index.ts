import { Hono } from "hono";
import type { WorkerBindings } from "../../../env";
import { lmsGetBookingsRoutes } from "./bookings";
import { lmsGetClassesRoutes } from "./classes";
import { lmsGetDownloadsRoutes } from "./downloads";
import { lmsGetLessonRoutes } from "./lesson";
import { lmsGetModulesRoutes } from "./modules";
import { lmsGetResourceSignedUrlRoutes } from "./resource-signed-url";
import { lmsGetSuppliersRoutes } from "./suppliers";

export const lmsGetRoutes = new Hono<{ Bindings: WorkerBindings }>();

lmsGetRoutes.route("/", lmsGetModulesRoutes);
lmsGetRoutes.route("/", lmsGetLessonRoutes);
lmsGetRoutes.route("/", lmsGetResourceSignedUrlRoutes);
lmsGetRoutes.route("/", lmsGetDownloadsRoutes);
lmsGetRoutes.route("/", lmsGetSuppliersRoutes);
lmsGetRoutes.route("/", lmsGetClassesRoutes);
lmsGetRoutes.route("/", lmsGetBookingsRoutes);
