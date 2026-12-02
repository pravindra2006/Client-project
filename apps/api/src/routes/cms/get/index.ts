import { Hono } from "hono";
import type { WorkerBindings } from "../../../env";
import { cmsGetHomeRoutes } from "./home";
import { cmsGetPageRoutes } from "./page";
import { cmsGetShellRoutes } from "./shell";

export const cmsGetRoutes = new Hono<{ Bindings: WorkerBindings }>();

cmsGetRoutes.route("/", cmsGetShellRoutes);
cmsGetRoutes.route("/", cmsGetHomeRoutes);
cmsGetRoutes.route("/", cmsGetPageRoutes);
