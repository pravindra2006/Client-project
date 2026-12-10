import { Hono } from "hono";
import {
  couponCreateSchema,
  couponPatchSchema,
  type AdminCouponsPayload,
} from "@devashish/shared";
import type { WorkerBindings } from "../../../env";
import { requireApiAdmin } from "../../../lib/auth";
import {
  getClientIp,
  isValidUuid,
  jsonError,
  jsonSuccess,
  recordAdminActivity,
} from "../../../lib/http";
import {
  generateCouponCode,
  runPlanReminders,
  sendCouponEmail,
  toCouponDto,
} from "../../../domains/coupons/coupon.service";

export const adminCouponsRoutes = new Hono<{ Bindings: WorkerBindings }>();

const couponInclude = {
  assignedUser: { select: { email: true, name: true } },
  package: { select: { name: true } },
} as const;

adminCouponsRoutes.get("/coupons", async (c) => {
  const auth = await requireApiAdmin(c, "/api/admin/coupons");
  if (!auth.ok) return auth.response;
  const { prisma } = auth.ctx;

  const [coupons, users, packages, enrolled] = await Promise.all([
    prisma.coupon.findMany({
      orderBy: { createdAt: "desc" },
      include: couponInclude,
    }),
    prisma.user.findMany({
      where: { role: "student" },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        email: true,
        createdAt: true,
        planReminderSentAt: true,
      },
    }),
    prisma.package.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: "asc" },
      select: { id: true, name: true, priceInr: true },
    }),
    prisma.enrollment.findMany({ select: { userId: true } }),
  ]);
  const usersWithPlan = new Set(enrolled.map((e) => e.userId));

  const payload: AdminCouponsPayload = {
    coupons: coupons.map(toCouponDto),
    users: users.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      hasPlan: usersWithPlan.has(u.id),
      planReminderSentAt: u.planReminderSentAt?.toISOString() ?? null,
      createdAt: u.createdAt.toISOString(),
    })),
    packages,
  };
  return jsonSuccess(c, payload);
});

adminCouponsRoutes.post("/coupons", async (c) => {
  const auth = await requireApiAdmin(c, "/api/admin/coupons");
  if (!auth.ok) return auth.response;
  const { prisma } = auth.ctx;

  const parsed = couponCreateSchema.safeParse(
    await c.req.json().catch(() => null),
  );
  if (!parsed.success) {
    return jsonError(
      c,
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Invalid coupon details.",
      400,
    );
  }
  const input = parsed.data;

  const assignedUser = input.assignedUserId
    ? await prisma.user.findUnique({ where: { id: input.assignedUserId } })
    : null;
  if (input.assignedUserId && !assignedUser) {
    return jsonError(c, "USER_NOT_FOUND", "Selected user was not found.", 404);
  }
  const pkg = input.packageId
    ? await prisma.package.findUnique({ where: { id: input.packageId } })
    : null;
  if (input.packageId && !pkg) {
    return jsonError(
      c,
      "PACKAGE_NOT_FOUND",
      "Selected plan was not found.",
      404,
    );
  }
  if (input.sendEmail && !assignedUser) {
    return jsonError(
      c,
      "VALIDATION_ERROR",
      "Pick a user to email this coupon to.",
      400,
    );
  }

  const code = input.code ?? generateCouponCode();
  const expiresAt = input.validForDays
    ? new Date(Date.now() + input.validForDays * 86_400_000)
    : null;

  let created = await prisma.coupon.create({
    data: {
      code,
      description: input.description || null,
      discountType: input.discountType,
      discountValue: input.discountValue,
      assignedUserId: assignedUser?.id ?? null,
      packageId: pkg?.id ?? null,
      maxRedemptions: input.maxRedemptions,
      expiresAt,
      createdBy: auth.ctx.user.id,
    },
    include: couponInclude,
  });

  let emailError: string | null = null;
  if (input.sendEmail && assignedUser) {
    const outcome = await sendCouponEmail(c.env, {
      to: assignedUser.email,
      name: assignedUser.name,
      code,
      discountType: input.discountType,
      discountValue: input.discountValue,
      expiresAt,
      packageName: pkg?.name,
    });
    if (outcome.sent) {
      created = await prisma.coupon.update({
        where: { id: created.id },
        data: { emailSentAt: new Date() },
        include: couponInclude,
      });
    } else {
      if (!outcome.skipped) {
        console.error(
          "[CouponEmail] Failed to send coupon email",
          created.id,
          outcome.error,
        );
      }
      emailError = outcome.skipped
        ? "Coupon created, but email is not configured (RESEND_API_KEY missing)."
        : "Coupon created, but the email could not be sent.";
    }
  }

  await recordAdminActivity(prisma, {
    actorId: auth.ctx.user.id,
    action: "ADMIN_COUPON_CREATE",
    entityType: "coupons",
    entityId: created.id,
    diffJson: {
      code,
      assignedUserId: assignedUser?.id ?? null,
      discountType: input.discountType,
      discountValue: input.discountValue,
    },
    ipAddress: getClientIp(c),
  });

  return jsonSuccess(
    c,
    { coupon: toCouponDto(created), emailError },
    { status: 201 },
  );
});

adminCouponsRoutes.patch("/coupons", async (c) => {
  const auth = await requireApiAdmin(c, "/api/admin/coupons");
  if (!auth.ok) return auth.response;

  const parsed = couponPatchSchema.safeParse(
    await c.req.json().catch(() => null),
  );
  if (!parsed.success) {
    return jsonError(c, "VALIDATION_ERROR", "Invalid coupon update.", 400);
  }

  const updated = await auth.ctx.prisma.coupon.update({
    where: { id: parsed.data.couponId },
    data: { isActive: parsed.data.isActive },
    include: couponInclude,
  });

  await recordAdminActivity(auth.ctx.prisma, {
    actorId: auth.ctx.user.id,
    action: parsed.data.isActive
      ? "ADMIN_COUPON_ACTIVATE"
      : "ADMIN_COUPON_DEACTIVATE",
    entityType: "coupons",
    entityId: updated.id,
    ipAddress: getClientIp(c),
  });

  return jsonSuccess(c, { coupon: toCouponDto(updated) });
});

adminCouponsRoutes.post("/coupons/:id/email", async (c) => {
  const auth = await requireApiAdmin(c, "/api/admin/coupons");
  if (!auth.ok) return auth.response;

  const id = c.req.param("id");
  if (!isValidUuid(id)) {
    return jsonError(c, "VALIDATION_ERROR", "Invalid coupon.", 400);
  }
  const coupon = await auth.ctx.prisma.coupon.findUnique({
    where: { id },
    include: {
      assignedUser: { select: { email: true, name: true } },
      package: { select: { name: true } },
    },
  });
  if (!coupon) {
    return jsonError(c, "NOT_FOUND", "Coupon not found.", 404);
  }
  if (!coupon.assignedUser) {
    return jsonError(
      c,
      "NO_ASSIGNED_USER",
      "Only coupons assigned to a user can be emailed.",
      400,
    );
  }

  const outcome = await sendCouponEmail(c.env, {
    to: coupon.assignedUser.email,
    name: coupon.assignedUser.name,
    code: coupon.code,
    discountType: coupon.discountType,
    discountValue: coupon.discountValue,
    expiresAt: coupon.expiresAt,
    packageName: coupon.package?.name,
  });
  if (!outcome.sent) {
    if (!outcome.skipped) {
      console.error(
        "[CouponEmail] Failed to resend coupon email",
        coupon.id,
        outcome.error,
      );
    }
    return jsonError(
      c,
      outcome.skipped ? "EMAIL_NOT_CONFIGURED" : "EMAIL_FAILED",
      outcome.skipped
        ? "Email is not configured (RESEND_API_KEY missing)."
        : "The email could not be sent. Please try again.",
      422,
    );
  }

  const updated = await auth.ctx.prisma.coupon.update({
    where: { id },
    data: { emailSentAt: new Date() },
    include: couponInclude,
  });
  return jsonSuccess(c, { coupon: toCouponDto(updated) });
});

adminCouponsRoutes.delete("/coupons", async (c) => {
  const auth = await requireApiAdmin(c, "/api/admin/coupons");
  if (!auth.ok) return auth.response;

  const id = c.req.query("id");
  if (!isValidUuid(id)) {
    return jsonError(c, "VALIDATION_ERROR", "Invalid coupon.", 400);
  }

  await auth.ctx.prisma.coupon.delete({ where: { id } });
  await recordAdminActivity(auth.ctx.prisma, {
    actorId: auth.ctx.user.id,
    action: "ADMIN_COUPON_DELETE",
    entityType: "coupons",
    entityId: id,
    ipAddress: getClientIp(c),
  });
  return jsonSuccess(c, { deleted: true, id });
});

/** Manually trigger the "signed up but no plan" reminder run (same as the daily cron). */
adminCouponsRoutes.post("/plan-reminders/run", async (c) => {
  const auth = await requireApiAdmin(c, "/api/admin/plan-reminders/run");
  if (!auth.ok) return auth.response;

  const result = await runPlanReminders(auth.ctx.prisma, c.env);
  await recordAdminActivity(auth.ctx.prisma, {
    actorId: auth.ctx.user.id,
    action: "ADMIN_PLAN_REMINDERS_RUN",
    entityType: "users",
    diffJson: { ...result },
    ipAddress: getClientIp(c),
  });
  return jsonSuccess(c, result);
});
