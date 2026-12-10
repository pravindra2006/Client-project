import type { CouponDto } from "@devashish/shared";
import type { DbClient } from "../../db/prisma";
import type { WorkerBindings } from "../../env";
import { escapeHtml, sendTransactionalEmail } from "../../lib/http/email";

/** Razorpay rejects orders below ₹1. */
export const MIN_GATEWAY_AMOUNT_PAISE = 100;

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function generateCouponCode(prefix = "DPH"): string {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  const body = Array.from(
    bytes,
    (b) => CODE_ALPHABET[b % CODE_ALPHABET.length],
  ).join("");
  return `${prefix}-${body}`;
}

type CouponRow = NonNullable<
  Awaited<ReturnType<DbClient["coupon"]["findUnique"]>>
>;

export type CouponQuoteResult =
  | {
      ok: true;
      coupon: CouponRow;
      originalPaise: number;
      discountPaise: number;
      finalPaise: number;
    }
  | { ok: false; code: string; message: string };

/**
 * Validates a coupon for a given user + package and computes the discounted amount.
 * A final amount between 0 and ₹1 is rounded up to ₹1 (gateway minimum);
 * exactly 0 means the plan is fully free and can be activated without checkout.
 */
export async function quoteCoupon(
  prisma: DbClient,
  input: {
    code: string;
    userId: string;
    packageId: string;
    priceInr: number;
  },
): Promise<CouponQuoteResult> {
  const coupon = await prisma.coupon.findUnique({
    where: { code: input.code.trim().toUpperCase() },
  });

  const invalid = (message: string, code = "INVALID_COUPON") =>
    ({ ok: false, code, message }) as const;

  if (!coupon || !coupon.isActive) {
    return invalid("This coupon code is not valid.");
  }
  if (coupon.assignedUserId && coupon.assignedUserId !== input.userId) {
    return invalid("This coupon is not valid for your account.");
  }
  if (coupon.packageId && coupon.packageId !== input.packageId) {
    return invalid("This coupon is not valid for the selected plan.");
  }
  if (coupon.expiresAt && coupon.expiresAt.getTime() < Date.now()) {
    return invalid("This coupon has expired.", "COUPON_EXPIRED");
  }
  if (coupon.redemptionCount >= coupon.maxRedemptions) {
    return invalid("This coupon has already been used.", "COUPON_EXHAUSTED");
  }

  const originalPaise = Math.round(Number(input.priceInr) * 100);
  const rawDiscount =
    coupon.discountType === "flat"
      ? Math.round(coupon.discountValue * 100)
      : Math.round((originalPaise * coupon.discountValue) / 100);
  const discountPaise = Math.min(Math.max(rawDiscount, 0), originalPaise);

  let finalPaise = originalPaise - discountPaise;
  if (finalPaise > 0 && finalPaise < MIN_GATEWAY_AMOUNT_PAISE) {
    finalPaise = MIN_GATEWAY_AMOUNT_PAISE;
  }

  return {
    ok: true,
    coupon,
    originalPaise,
    discountPaise: originalPaise - finalPaise,
    finalPaise,
  };
}

export function toCouponDto(
  row: CouponRow & {
    assignedUser?: { email: string; name: string } | null;
    package?: { name: string } | null;
  },
): CouponDto {
  return {
    id: row.id,
    code: row.code,
    description: row.description,
    discountType: row.discountType === "flat" ? "flat" : "percent",
    discountValue: row.discountValue,
    assignedUserId: row.assignedUserId,
    assignedUserEmail: row.assignedUser?.email ?? null,
    assignedUserName: row.assignedUser?.name ?? null,
    packageId: row.packageId,
    packageName: row.package?.name ?? null,
    maxRedemptions: row.maxRedemptions,
    redemptionCount: row.redemptionCount,
    expiresAt: row.expiresAt ? row.expiresAt.toISOString() : null,
    isActive: row.isActive,
    emailSentAt: row.emailSentAt ? row.emailSentAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
  };
}

function appBaseUrl(env: WorkerBindings): string {
  return (env.APP_URL || "https://devashish-web.pages.dev").replace(/\/$/, "");
}

function emailShell(body: string): string {
  return `<div style="font-family:Arial,Helvetica,sans-serif;max-width:560px;margin:0 auto;color:#1f2937;line-height:1.6">${body}<p style="margin-top:32px;font-size:12px;color:#6b7280">Devashish Perfumery House</p></div>`;
}

function ctaButton(href: string, label: string): string {
  return `<p style="margin:24px 0"><a href="${escapeHtml(href)}" style="background:#1e3a5f;color:#fff;padding:12px 22px;border-radius:8px;text-decoration:none;font-weight:600">${escapeHtml(label)}</a></p>`;
}

export function describeDiscount(coupon: {
  discountType: string;
  discountValue: number;
}): string {
  return coupon.discountType === "flat"
    ? `₹${coupon.discountValue.toLocaleString("en-IN")} off`
    : `${coupon.discountValue}% off`;
}

export async function sendCouponEmail(
  env: WorkerBindings,
  input: {
    to: string;
    name: string;
    code: string;
    discountType: string;
    discountValue: number;
    expiresAt: Date | null;
    packageName?: string | null;
  },
) {
  const plansUrl = `${appBaseUrl(env)}/consultancy/packages?coupon=${encodeURIComponent(input.code)}`;
  const expiry = input.expiresAt
    ? `<p>Valid till <strong>${input.expiresAt.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}</strong>.</p>`
    : "";
  const scope = input.packageName
    ? ` on the <strong>${escapeHtml(input.packageName)}</strong> plan`
    : " on any plan";

  return sendTransactionalEmail(env, {
    to: input.to,
    subject: `Your personal coupon: ${describeDiscount(input)} — Devashish Perfumery House`,
    html: emailShell(`
      <p>Hi ${escapeHtml(input.name || "there")},</p>
      <p>We've created a personal coupon for you — <strong>${escapeHtml(describeDiscount(input))}</strong>${scope}.</p>
      <p style="font-size:22px;letter-spacing:2px;font-weight:700;background:#f3f4f6;padding:12px 16px;border-radius:8px;display:inline-block">${escapeHtml(input.code)}</p>
      ${expiry}
      ${ctaButton(plansUrl, "Apply coupon & unlock")}
    `),
  });
}

function reminderEmailHtml(env: WorkerBindings, name: string): string {
  const plansUrl = `${appBaseUrl(env)}/consultancy/packages`;
  return emailShell(`
    <p>Hi ${escapeHtml(name || "there")},</p>
    <p>You signed in to the Devashish Consultancy portal a couple of days ago, but haven't picked a plan yet.</p>
    <p>With a plan you unlock the verified supplier directory, step-by-step business roadmap, downloads and 1-on-1 advisory — everything needed to start your own fragrance / agarbatti brand.</p>
    ${ctaButton(plansUrl, "View plans")}
    <p>Have questions before you decide? Just reply to this email and our team will help.</p>
  `);
}

export interface PlanReminderRunResult {
  candidates: number;
  sent: number;
  skipped: number;
  failed: number;
}

const DEFAULT_DELAY_DAYS = 2;
/** Users older than this are not emailed (avoids blasting old accounts on first deploy). */
const DEFAULT_LOOKBACK_DAYS = 14;
/** Keep each run well within Worker subrequest limits. */
const MAX_EMAILS_PER_RUN = 40;

function readPositiveInt(raw: string | undefined, fallback: number): number {
  const n = Number(raw);
  return Number.isInteger(n) && n > 0 ? n : fallback;
}

/**
 * Emails every active student who signed up `PLAN_REMINDER_DELAY_DAYS` (default 2) or more
 * days ago, has never had an enrollment or a captured payment, and hasn't been reminded yet.
 */
export async function runPlanReminders(
  prisma: DbClient,
  env: WorkerBindings,
  now = new Date(),
): Promise<PlanReminderRunResult> {
  const delayDays = readPositiveInt(
    env.PLAN_REMINDER_DELAY_DAYS,
    DEFAULT_DELAY_DAYS,
  );
  const lookbackDays = Math.max(
    readPositiveInt(env.PLAN_REMINDER_LOOKBACK_DAYS, DEFAULT_LOOKBACK_DAYS),
    delayDays + 1,
  );
  const day = 86_400_000;

  const candidates = await prisma.user.findMany({
    where: {
      role: "student",
      status: "active",
      planReminderSentAt: null,
      createdAt: {
        lte: new Date(now.getTime() - delayDays * day),
        gte: new Date(now.getTime() - lookbackDays * day),
      },
      enrollments: { none: {} },
      payments: { none: { status: "captured" } },
    },
    select: { id: true, email: true, name: true },
    orderBy: { createdAt: "asc" },
    take: MAX_EMAILS_PER_RUN,
  });

  const result: PlanReminderRunResult = {
    candidates: candidates.length,
    sent: 0,
    skipped: 0,
    failed: 0,
  };

  for (const user of candidates) {
    const outcome = await sendTransactionalEmail(env, {
      to: user.email,
      subject: "You haven't picked a plan yet — Devashish Consultancy",
      html: reminderEmailHtml(env, user.name),
    });

    if (outcome.sent) {
      result.sent += 1;
      await prisma.user.update({
        where: { id: user.id },
        data: { planReminderSentAt: new Date() },
      });
    } else if (outcome.skipped) {
      result.skipped += 1;
    } else {
      result.failed += 1;
      console.error("[PlanReminder] Email failed", user.id, outcome.error);
    }
  }

  return result;
}
