import { Hono } from "hono";
import type { WorkerBindings } from "../../../env";
import { studentGetMeRoutes } from "./me";

export const studentGetRoutes = new Hono<{ Bindings: WorkerBindings }>();

studentGetRoutes.route("/", studentGetMeRoutes);
