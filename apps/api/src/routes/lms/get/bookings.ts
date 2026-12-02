import { Hono } from "hono";
import type { WorkerBindings } from "../../../env";
import { requireEnrolledStudent } from "../../../lib/auth";
import { jsonSuccess } from "../../../lib/http";

export const lmsGetBookingsRoutes = new Hono<{ Bindings: WorkerBindings }>();

lmsGetBookingsRoutes.get("/bookings", async (c) => {
  const guard = await requireEnrolledStudent(c);
  if (!guard.ok) return guard.response;

  const bookings = await guard.ctx.prisma.consultationBooking.findMany({
    where: { userId: guard.ctx.user.id },
    orderBy: { slotAt: "desc" },
  });

  const usedCredits = bookings.filter((b) =>
    ["pending", "confirmed", "completed"].includes(b.status),
  ).length;

  return jsonSuccess(c, {
    bookings,
    remainingCredits: Math.max(
      0,
      guard.access.totalConsultationCredits - usedCredits,
    ),
    defaultEnrollmentId: guard.access.activeEnrollments[0]?.id ?? null,
  });
});
