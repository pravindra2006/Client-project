import { Hono } from "hono";
import type { WorkerBindings } from "../../../env";
import { lmsPostBookingsRoutes } from "./bookings";
import { lmsPostProgressRoutes } from "./progress";

export const lmsPostRoutes = new Hono<{ Bindings: WorkerBindings }>();

lmsPostRoutes.route("/", lmsPostBookingsRoutes);
lmsPostRoutes.route("/", lmsPostProgressRoutes);
