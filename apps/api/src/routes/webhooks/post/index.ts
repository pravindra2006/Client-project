import { Hono } from "hono";
import type { WorkerBindings } from "../../../env";
import { webhooksPostRazorpayRoutes } from "./razorpay";

export const webhooksPostRoutes = new Hono<{ Bindings: WorkerBindings }>();

webhooksPostRoutes.route("/", webhooksPostRazorpayRoutes);
