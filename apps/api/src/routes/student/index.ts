import { Hono } from "hono";
import type { WorkerBindings } from "../../env";
import { studentGetRoutes } from "./get";

export const studentRoutes = new Hono<{ Bindings: WorkerBindings }>();

studentRoutes.route("/", studentGetRoutes);
