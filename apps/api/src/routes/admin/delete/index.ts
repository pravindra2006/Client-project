import { Hono } from "hono";
import type { WorkerBindings } from "../../../env";
import { adminCmsDeleteRoute } from "./cms";
import { adminConsultancyDeleteRoute } from "./consultancy";
import { adminProductsDeleteRoute } from "./products";

export const adminDeleteRoutes = new Hono<{ Bindings: WorkerBindings }>();

adminDeleteRoutes.route("/", adminCmsDeleteRoute);
adminDeleteRoutes.route("/", adminProductsDeleteRoute);
adminDeleteRoutes.route("/", adminConsultancyDeleteRoute);
