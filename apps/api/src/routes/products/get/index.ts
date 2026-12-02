import { Hono } from "hono";
import type { WorkerBindings } from "../../../env";
import { productsGetBySlugRoutes } from "./by-slug";
import { productsGetListRoutes } from "./list";

export const productsGetRoutes = new Hono<{ Bindings: WorkerBindings }>();

productsGetRoutes.route("/", productsGetListRoutes);
productsGetRoutes.route("/", productsGetBySlugRoutes);
