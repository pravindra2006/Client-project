import { Hono } from "hono";
import type { WorkerBindings } from "../../../env";
import { adminConsultancyPostRoute } from "./consultancy";
import { adminPaymentsPostRoute } from "./payments";
import { adminProductsPostRoute } from "./products";
import { adminStorageUploadPostRoute } from "./storage-upload";
import { adminStudentsPostRoute } from "./students";

export const adminPostRoutes = new Hono<{ Bindings: WorkerBindings }>();

adminPostRoutes.route("/", adminProductsPostRoute);
adminPostRoutes.route("/", adminConsultancyPostRoute);
adminPostRoutes.route("/", adminStorageUploadPostRoute);
adminPostRoutes.route("/", adminStudentsPostRoute);
adminPostRoutes.route("/", adminPaymentsPostRoute);
