import { Hono } from "hono";
import type { WorkerBindings } from "../../../env";
import { adminCmsGetRoute } from "./cms";
import { adminConsultancyGetRoute } from "./consultancy";
import { adminEnquiriesGetRoute } from "./enquiries";
import { adminOverviewGetRoute } from "./overview";
import { adminPaymentsGetRoute } from "./payments";
import { adminProductsGetRoute } from "./products";
import { adminStudentsGetRoute } from "./students";
import { adminUsersGetRoute } from "./users";

export const adminGetRoutes = new Hono<{ Bindings: WorkerBindings }>();

adminGetRoutes.route("/", adminOverviewGetRoute);
adminGetRoutes.route("/", adminCmsGetRoute);
adminGetRoutes.route("/", adminProductsGetRoute);
adminGetRoutes.route("/", adminEnquiriesGetRoute);
adminGetRoutes.route("/", adminConsultancyGetRoute);
adminGetRoutes.route("/", adminStudentsGetRoute);
adminGetRoutes.route("/", adminPaymentsGetRoute);
adminGetRoutes.route("/", adminUsersGetRoute);
