import { Hono } from "hono";
import type { WorkerBindings } from "../../env";
import { paymentsPostRoutes } from "./post";

export {
  activateEnrollmentTransaction,
  PaymentNotFoundError,
  revokePaymentAccess,
} from "./activate-enrollment";

export const paymentsRoutes = new Hono<{ Bindings: WorkerBindings }>();

paymentsRoutes.route("/", paymentsPostRoutes);
