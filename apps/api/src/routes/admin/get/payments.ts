import { Hono } from "hono";
import type { WorkerBindings } from "../../../env";
import { requireApiAdmin } from "../../../lib/auth";
import { jsonSuccess } from "../../../lib/http";

export const adminPaymentsGetRoute = new Hono<{ Bindings: WorkerBindings }>();

adminPaymentsGetRoute.get("/payments", async (c) => {
  const auth = await requireApiAdmin(c, "/api/admin/payments");
  if (!auth.ok) return auth.response;

  const [payments, webhookEvents] = await Promise.all([
    auth.ctx.prisma.payment.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
    auth.ctx.prisma.webhookEvent.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
    }),
  ]);

  return jsonSuccess(c, { payments, webhookEvents });
});
