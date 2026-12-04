import { Hono } from "hono";
import type { WorkerBindings } from "../../../env";
import { packagesPostConsultancyRequestRoutes } from "./consultancy-request";

export const packagesPostRoutes = new Hono<{ Bindings: WorkerBindings }>();

packagesPostRoutes.route("/", packagesPostConsultancyRequestRoutes);
