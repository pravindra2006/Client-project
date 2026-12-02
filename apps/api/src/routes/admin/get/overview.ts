import { Hono } from "hono";
import type { WorkerBindings } from "../../../env";
import { requireApiAdmin } from "../../../lib/auth";
import { jsonSuccess } from "../../../lib/http";

export const adminOverviewGetRoute = new Hono<{ Bindings: WorkerBindings }>();

adminOverviewGetRoute.get("/overview", async (c) => {
  const auth = await requireApiAdmin(c, "/api/admin/overview");
  if (!auth.ok) return auth.response;

  const prisma = auth.ctx.prisma;
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  const [
    totalProducts,
    newEnquiries,
    activePaidStudents,
    monthlyPayments,
    upcomingLiveClasses,
    recentLogs,
  ] = await Promise.all([
    prisma.product.count(),
    prisma.enquiry.count({ where: { status: "new" } }),
    prisma.enrollment.count({
      where: {
        status: "active",
        OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
      },
    }),
    prisma.payment.findMany({
      where: { status: "captured", verifiedAt: { gte: monthStart } },
      select: { amountPaise: true },
    }),
    prisma.liveClass.count({
      where: {
        status: { in: ["scheduled", "live"] },
        scheduledAt: { gte: now },
      },
    }),
    prisma.activityLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
  ]);

  const monthlyRevenueInr = Math.round(
    monthlyPayments.reduce((s, r) => s + r.amountPaise, 0) / 100,
  );

  return jsonSuccess(c, {
    totalProducts,
    newEnquiries,
    activePaidStudents,
    monthlyRevenueInr,
    upcomingLiveClasses,
    recentLogs,
  });
});
