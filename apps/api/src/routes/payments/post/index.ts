import { Hono } from "hono";
import type { WorkerBindings } from "../../../env";
import { paymentsPostCreateOrderRoutes } from "./create-order";
import { paymentsPostQuoteCouponRoutes } from "./quote-coupon";
import { paymentsPostVerifyRoutes } from "./verify";

export const paymentsPostRoutes = new Hono<{ Bindings: WorkerBindings }>();

paymentsPostRoutes.route("/", paymentsPostCreateOrderRoutes);
paymentsPostRoutes.route("/", paymentsPostVerifyRoutes);
paymentsPostRoutes.route("/", paymentsPostQuoteCouponRoutes);
