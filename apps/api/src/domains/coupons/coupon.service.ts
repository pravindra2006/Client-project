import type { CouponDto } from "@devashish/shared";
import type { DbClient } from "../../db/prisma";
import type { WorkerBindings } from "../../env";
import {
  EMAIL_ICONS,
  emailCtaButton,
  escapeHtml,
  getAppBaseUrl,
  renderBrandedEmail,
  renderDetailRows,
  sendTransactionalEmail,
} from "../../lib/http/email";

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

export function describeDiscount(coupon: {
  discountType: string;
  discountValue: number;
}): string {
  return coupon.discountType === "flat"
    ? `INR ${coupon.discountValue.toLocaleString("en-IN")} off`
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
  const baseUrl = getAppBaseUrl(env);
  const plansUrl = `${baseUrl}/consultancy/packages?coupon=${encodeURIComponent(input.code)}`;
  const discountText = describeDiscount(input);
  const expiryText = input.expiresAt
    ? input.expiresAt.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "No expiry";
  const planText = input.packageName || "All Consultancy Plans";

  const couponTicketHtml = `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:22px 0;background-color:#faf6ef;border:1.5px dashed #8c6d3f;border-radius:12px">
      <tr>
        <td align="center" style="padding:22px 20px">
          <div style="display:inline-block;padding:4px 12px;border-radius:999px;background-color:#f5f0e6;border:1px solid #e7d9bf;font-size:12px;font-weight:700;color:#745932;letter-spacing:0.6px;text-transform:uppercase;margin-bottom:12px">
            ${EMAIL_ICONS.ticket}
            <span style="vertical-align:middle;margin-left:5px">${escapeHtml(discountText)}</span>
          </div>
          <div style="font-family:'JetBrains Mono','Courier New',Courier,monospace;font-size:26px;font-weight:700;letter-spacing:3px;color:#0f2440;background-color:#ffffff;border:1px solid #e7e2d8;border-radius:8px;padding:12px 20px;display:inline-block">
            ${escapeHtml(input.code)}
          </div>
          <p style="margin:12px 0 0 0;font-size:12px;color:#475569">
            Copy this code at checkout or click below to apply automatically.
          </p>
        </td>
      </tr>
    </table>
  `;

  return sendTransactionalEmail(env, {
    to: input.to,
    subject: `Your personal coupon: ${discountText} — Devashish Perfumery House`,
    html: renderBrandedEmail({
      preheader: `Use code ${input.code} for ${discountText} on ${planText}.`,
      eyebrow: "Consultancy Privilege",
      heading: `Personal Savings: ${discountText}`,
      appUrl: baseUrl,
      bodyHtml: `
        <p style="margin:0 0 14px 0">Dear ${escapeHtml(input.name || "Partner")},</p>
        <p style="margin:0 0 10px 0;color:#475569">
          We have issued a personal discount code for your Devashish Consultancy account. Apply it directly on our plans page to unlock full access at your exclusive rate.
        </p>
        ${couponTicketHtml}
        ${renderDetailRows([
          { label: "Discount", value: discountText },
          { label: "Applicable Plan", value: planText },
          { label: "Valid Until", value: expiryText },
        ])}
        ${emailCtaButton(plansUrl, "Apply Coupon & Unlock Plan")}
      `,
    }),
  });
}

function reminderEmailHtml(env: WorkerBindings, name: string): string {
  const baseUrl = getAppBaseUrl(env);
  const plansUrl = `${baseUrl}/consultancy/packages`;
  const benefits = [
    "Verified raw-material, bottle, packaging, and machinery suppliers across India",
    "Step-by-step Agarbatti & D2C fragrance business setup roadmap",
    "Downloadable formulation sheets, cost calculators, and 1-on-1 advisory",
  ]
    .map(
      (item) => `
      <tr>
        <td width="24" valign="top" style="padding:6px 0">${EMAIL_ICONS.checkCircle}</td>
        <td style="padding:6px 0 6px 8px;font-size:14px;line-height:1.5;color:#1e293b">${escapeHtml(item)}</td>
      </tr>`,
    )
    .join("");

  return renderBrandedEmail({
    preheader:
      "Unlock the verified supplier directory, business roadmap, and 1-on-1 advisory.",
    eyebrow: "Consultancy Portal",
    heading: "Complete Your Consultancy Setup",
    appUrl: baseUrl,
    bodyHtml: `
      <p style="margin:0 0 14px 0">Dear ${escapeHtml(name || "Partner")},</p>
      <p style="margin:0 0 16px 0;color:#475569">
        You created your account on the Devashish Consultancy portal recently, and your dashboard is ready whenever you choose a membership bundle.
      </p>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:18px 0;background-color:#faf6ef;border:1px solid #e7e2d8;border-radius:10px;padding:14px 16px">
        ${benefits}
      </table>
      ${emailCtaButton(plansUrl, "Explore Membership Plans")}
      <p style="margin:18px 0 0 0;font-size:13px;color:#475569">
        Need help choosing the right bundle? Reply directly to this email and our advisory team will guide you.
      </p>
    `,
  });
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
