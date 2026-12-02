import { Hono } from "hono";
import type { WorkerBindings } from "../../../env";
import { adminEnquiriesPatchRoute } from "./enquiries";
import { adminStudentsPatchRoute } from "./students";
import { adminUsersPatchRoute } from "./users";

export const adminPatchRoutes = new Hono<{ Bindings: WorkerBindings }>();

adminPatchRoutes.route("/", adminEnquiriesPatchRoute);
adminPatchRoutes.route("/", adminStudentsPatchRoute);
adminPatchRoutes.route("/", adminUsersPatchRoute);
