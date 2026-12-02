import { Hono } from "hono";
import { z } from "zod";
import type { WorkerBindings } from "../../../env";
import { requireEnrolledStudent } from "../../../lib/auth";
import { jsonError, jsonSuccess } from "../../../lib/http";

const bookingSchema = z.object({
  enrollmentId: z.string().uuid(),
  slotAt: z.string().datetime(),
  topic: z.string().trim().min(5).max(240),
  notes: z.string().trim().max(1000).optional(),
});

export const lmsPostBookingsRoutes = new Hono<{ Bindings: WorkerBindings }>();

lmsPostBookingsRoutes.post("/bookings", async (c) => {
  const guard = await requireEnrolledStudent(c);
  if (!guard.ok) return guard.response;

  const parsed = bookingSchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) {
    return jsonError(
      c,
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Invalid booking payload.",
      400,
    );
  }

  const matching = guard.access.activeEnrollments.find(
    (e) => e.id === parsed.data.enrollmentId,
  );
  if (!matching) {
    return jsonError(c, "FORBIDDEN", "Invalid enrollment for booking.", 403);
  }

  const used = await guard.ctx.prisma.consultationBooking.count({
    where: {
      userId: guard.ctx.user.id,
      status: { in: ["pending", "confirmed", "completed"] },
    },
  });

  if (used >= guard.access.totalConsultationCredits) {
    return jsonError(
      c,
      "CREDITS_EXHAUSTED",
      "All 1-on-1 consultation credits have been used.",
      403,
    );
  }

  const booking = await guard.ctx.prisma.consultationBooking.create({
    data: {
      userId: guard.ctx.user.id,
      enrollmentId: matching.id,
      slotAt: new Date(parsed.data.slotAt),
      topic: parsed.data.topic,
      notes: parsed.data.notes || null,
      status: "pending",
    },
  });

  return jsonSuccess(c, booking, { status: 201 });
});
