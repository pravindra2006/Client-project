import { Hono } from "hono";
import type { WorkerBindings } from "../../env";
import { productsGetRoutes } from "./get";

export const productsRoutes = new Hono<{ Bindings: WorkerBindings }>();

productsRoutes.route("/", productsGetRoutes);
