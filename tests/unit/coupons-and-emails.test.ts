import { afterEach, describe, expect, it, vi } from "vitest";
import { app } from "../../apps/api/src/index";
import { runPlanReminders } from "../../apps/api/src/domains/coupons/coupon.service";
import { sendTransactionalEmail } from "../../apps/api/src/lib/http/email";
import { getPreviewPrismaClient } from "../../apps/api/src/lib/preview/prisma-mock";
import { getPreviewStore } from "../../apps/api/src/lib/preview/seed-state";

const PREVIEW_ENV = {
  LOCAL_PREVIEW_MODE: "true",
  PREVIEW_ADMIN_EMAIL: "admin@coupons.local",
  PREVIEW_ADMIN_PASSWORD: "TestPassword@2026",
  APP_URL: "https://shop.example.com",
};

async function loginAsAdmin(env: Record<string, string>): Promise<string> {
  const res = await app.request(
    "/api/auth/sign-in/email",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: env.PREVIEW_ADMIN_EMAIL,
        password: env.PREVIEW_ADMIN_PASSWORD,
      }),
    },
    env,
  );
  expect(res.status).toBe(200);
  return (res.headers.get("set-cookie") ?? "").split(";")[0] ?? "";
}

async function signUpMember(
  input: { name: string; email: string; password: string },
  env: Record<string, string>,
): Promise<{ cookie: string; userId: string }> {
  const res = await app.request(
    "/api/auth/sign-up/email",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    },
    env,
  );
  expect(res.status).toBe(200);
  const body = (await res.json()) as { user: { id: string } };
  const cookie = (res.headers.get("set-cookie") ?? "").split(";")[0] ?? "";
  return { cookie, userId: body.user.id };
}

describe("Coupons & Transactional Email System", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("handles missing RESEND_API_KEY and empty EMAIL_FROM safely", async () => {
    const skipped = await sendTransactionalEmail(PREVIEW_ENV, {
      to: "user@example.com",
      subject: "Test",
      html: "<p>Hello</p>",
    });
    expect(skipped).toEqual({ sent: false, skipped: true });

    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(
        new Response(JSON.stringify({ id: "email_1" }), { status: 200 }),
      );

    const sent = await sendTransactionalEmail(
      { ...PREVIEW_ENV, RESEND_API_KEY: "re_test_123", EMAIL_FROM: "   " },
      {
        to: "user@example.com",
        subject: "Test",
        html: "<p>Hello</p>",
      },
    );
    expect(sent).toEqual({ sent: true });
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [, init] = fetchSpy.mock.calls[0]!;
    const payload = JSON.parse(String(init?.body)) as { from: string };
    expect(payload.from).toContain("noreply@devashishperfumeryhouse.com");
  });

  it("sends email via Brevo API key (no domain DNS needed) and Gmail Apps Script relay", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ messageId: "<brevo_1>" }), {
          status: 201,
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ ok: true }), { status: 200 }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ ok: false, error: "Bad secret" }), {
          status: 200,
        }),
      );

    const brevoRes = await sendTransactionalEmail(
      {
        ...PREVIEW_ENV,
        BREVO_API_KEY: "xkeysib-test-123",
        EMAIL_FROM: "Devashish Desk <devashish@gmail.com>",
      },
      {
        to: "buyer@example.com",
        subject: "Coupon",
        html: "<p>Use SAVE20</p>",
      },
    );
    expect(brevoRes).toEqual({ sent: true });
    const [brevoUrl, brevoInit] = fetchSpy.mock.calls[0]!;
    expect(brevoUrl).toBe("https://api.brevo.com/v3/smtp/email");
    expect((brevoInit?.headers as Record<string, string>)["api-key"]).toBe(
      "xkeysib-test-123",
    );
    expect(JSON.parse(String(brevoInit?.body))).toMatchObject({
      sender: { name: "Devashish Desk", email: "devashish@gmail.com" },
      to: [{ email: "buyer@example.com" }],
      subject: "Coupon",
    });

    const gmailOk = await sendTransactionalEmail(
      {
        ...PREVIEW_ENV,
        GMAIL_WEBHOOK_URL: "https://script.google.com/macros/s/test/exec",
        GMAIL_WEBHOOK_SECRET: "sec_123",
      },
      {
        to: "buyer@example.com",
        subject: "Reminder",
        html: "<p>Pick a plan</p>",
      },
    );
    expect(gmailOk).toEqual({ sent: true });

    const gmailErr = await sendTransactionalEmail(
      {
        ...PREVIEW_ENV,
        GMAIL_WEBHOOK_URL: "https://script.google.com/macros/s/test/exec",
        GMAIL_WEBHOOK_SECRET: "wrong",
      },
      {
        to: "buyer@example.com",
        subject: "Reminder",
        html: "<p>Pick a plan</p>",
      },
    );
    expect(gmailErr).toEqual({ sent: false, error: "Bad secret" });
  });

  it("validates coupons, sends coupon emails, activates 100% free checkout, and blocks refund on free orders", async () => {
    const adminCookie = await loginAsAdmin(PREVIEW_ENV);
    const studentA = await signUpMember(
      {
        name: "Neha Sharma",
        email: "neha.coupon@example.com",
        password: "Password@123",
      },
      PREVIEW_ENV,
    );
    const studentB = await signUpMember(
      {
        name: "Vikram Joshi",
        email: "vikram.coupon@example.com",
        password: "Password@123",
      },
      PREVIEW_ENV,
    );

    const pkgsRes = await app.request("/api/packages", {}, PREVIEW_ENV);
    const pkgsJson = (await pkgsRes.json()) as {
      data: { packages: Array<{ id: string; priceInr: number }> };
    };
    const pkg1 = pkgsJson.data.packages[0]!;
    const pkg2 = pkgsJson.data.packages[1]!;

    // 1. Create coupon with sendEmail=true when RESEND_API_KEY is missing -> creates coupon with emailError
    const noEmailCreate = await app.request(
      "/api/admin/coupons",
      {
        method: "POST",
        headers: { Cookie: adminCookie, "Content-Type": "application/json" },
        body: JSON.stringify({
          code: "NEHA100",
          discountType: "percent",
          discountValue: 100,
          assignedUserId: studentA.userId,
          packageId: pkg1.id,
          maxRedemptions: 1,
          validForDays: 15,
          sendEmail: true,
        }),
      },
      PREVIEW_ENV,
    );
    expect(noEmailCreate.status).toBe(201);
    const noEmailJson = (await noEmailCreate.json()) as {
      data: {
        coupon: { id: string; code: string; emailSentAt: string | null };
        emailError: string | null;
      };
    };
    expect(noEmailJson.data.coupon.code).toBe("NEHA100");
    expect(noEmailJson.data.coupon.emailSentAt).toBeNull();
    expect(noEmailJson.data.emailError).toContain("not configured");

    // 2. Duplicate code is rejected with 409
    const dupRes = await app.request(
      "/api/admin/coupons",
      {
        method: "POST",
        headers: { Cookie: adminCookie, "Content-Type": "application/json" },
        body: JSON.stringify({
          code: "NEHA100",
          discountType: "percent",
          discountValue: 10,
        }),
      },
      PREVIEW_ENV,
    );
    expect(dupRes.status).toBe(409);

    // 3. Resend without RESEND_API_KEY returns 422, and with RESEND_API_KEY succeeds via Resend
    const emailUnconfigured = await app.request(
      `/api/admin/coupons/${noEmailJson.data.coupon.id}/email`,
      { method: "POST", headers: { Cookie: adminCookie } },
      PREVIEW_ENV,
    );
    expect(emailUnconfigured.status).toBe(422);

    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(
        new Response(JSON.stringify({ id: "re_1" }), { status: 200 }),
      );

    const emailEnv = { ...PREVIEW_ENV, RESEND_API_KEY: "re_live_test" };
    const emailSentRes = await app.request(
      `/api/admin/coupons/${noEmailJson.data.coupon.id}/email`,
      { method: "POST", headers: { Cookie: adminCookie } },
      emailEnv,
    );
    expect(emailSentRes.status).toBe(200);
    const emailSentJson = (await emailSentRes.json()) as {
      data: { coupon: { emailSentAt: string | null } };
    };
    expect(emailSentJson.data.coupon.emailSentAt).toBeTruthy();
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [, sentInit] = fetchSpy.mock.calls[0]!;
    const sentBody = JSON.parse(String(sentInit?.body)) as { html: string };
    expect(sentBody.html).toContain("<svg");
    expect(sentBody.html).toContain("#1e3a5f");
    expect(sentBody.html).toContain("#8c6d3f");
    expect(sentBody.html).toContain("#fdfcf9");
    expect(sentBody.html).toContain("NEHA100");
    expect(sentBody.html).not.toMatch(/\p{Extended_Pictographic}/u);

    // Calling /email a second time for the same coupon must fail with 409 and never send twice
    const duplicateEmailRes = await app.request(
      `/api/admin/coupons/${noEmailJson.data.coupon.id}/email`,
      { method: "POST", headers: { Cookie: adminCookie } },
      emailEnv,
    );
    expect(duplicateEmailRes.status).toBe(409);
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    // 4. Student B cannot quote Student A's locked coupon; Student A cannot quote on pkg2
    const wrongUserQuote = await app.request(
      "/api/payments/quote-coupon",
      {
        method: "POST",
        headers: {
          Cookie: studentB.cookie,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ packageId: pkg1.id, couponCode: "NEHA100" }),
      },
      emailEnv,
    );
    expect(wrongUserQuote.status).toBe(400);

    const wrongPkgQuote = await app.request(
      "/api/payments/quote-coupon",
      {
        method: "POST",
        headers: {
          Cookie: studentA.cookie,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ packageId: pkg2.id, couponCode: "NEHA100" }),
      },
      emailEnv,
    );
    expect(wrongPkgQuote.status).toBe(400);

    // 5. Student A quotes NEHA100 on pkg1 -> finalPaise = 0
    const goodQuote = await app.request(
      "/api/payments/quote-coupon",
      {
        method: "POST",
        headers: {
          Cookie: studentA.cookie,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ packageId: pkg1.id, couponCode: "NEHA100" }),
      },
      emailEnv,
    );
    expect(goodQuote.status).toBe(200);
    const goodQuoteJson = (await goodQuote.json()) as {
      data: { finalPaise: number; discountPaise: number };
    };
    expect(goodQuoteJson.data.finalPaise).toBe(0);

    // 6. Student A activates free enrollment via /api/payments/create-order -> sends unlock email
    const freeOrder = await app.request(
      "/api/payments/create-order",
      {
        method: "POST",
        headers: {
          Cookie: studentA.cookie,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ packageId: pkg1.id, couponCode: "NEHA100" }),
      },
      emailEnv,
    );
    expect(freeOrder.status).toBe(201);
    const freeOrderJson = (await freeOrder.json()) as {
      data: { free: boolean; enrollmentId: string };
    };
    expect(freeOrderJson.data.free).toBe(true);
    expect(fetchSpy).toHaveBeenCalledTimes(2);

    // 7. Re-using NEHA100 fails because maxRedemptions=1 is now exhausted
    const exhaustedQuote = await app.request(
      "/api/payments/quote-coupon",
      {
        method: "POST",
        headers: {
          Cookie: studentA.cookie,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ packageId: pkg1.id, couponCode: "NEHA100" }),
      },
      emailEnv,
    );
    expect(exhaustedQuote.status).toBe(400);
    const exhaustedJson = (await exhaustedQuote.json()) as {
      error: { code: string };
    };
    expect(exhaustedJson.error.code).toBe("COUPON_EXHAUSTED");

    // 8. Admin refund on the free coupon payment is blocked cleanly
    const freePayment = getPreviewStore().payments.find(
      (p) =>
        p.userId === studentA.userId &&
        String(p.razorpayOrderId).startsWith("free_"),
    );
    expect(freePayment).toBeTruthy();
    const refundRes = await app.request(
      "/api/admin/payments",
      {
        method: "POST",
        headers: { Cookie: adminCookie, "Content-Type": "application/json" },
        body: JSON.stringify({ paymentId: freePayment!.id }),
      },
      emailEnv,
    );
    expect(refundRes.status).toBe(400);
    const refundJson = (await refundRes.json()) as { error: { code: string } };
    expect(refundJson.error.code).toBe("FREE_PAYMENT_NOT_REFUNDABLE");
  });

  it("runs plan reminder emails only for eligible 2-14 day old users without a plan and deduplicates", async () => {
    const adminCookie = await loginAsAdmin(PREVIEW_ENV);
    const dueStudent = await signUpMember(
      {
        name: "Due Student",
        email: "due.reminder@example.com",
        password: "Password@123",
      },
      PREVIEW_ENV,
    );
    const tooRecentStudent = await signUpMember(
      {
        name: "Recent Student",
        email: "recent.reminder@example.com",
        password: "Password@123",
      },
      PREVIEW_ENV,
    );

    const store = getPreviewStore();
    const threeDaysAgo = new Date(Date.now() - 3 * 86_400_000);
    const dueRow = store.users.find((u) => u.id === dueStudent.userId);
    expect(dueRow).toBeTruthy();
    dueRow!.createdAt = threeDaysAgo;

    // Recent student stays createdAt = now (< 2 days), so should not be emailed.
    const recentRow = store.users.find((u) => u.id === tooRecentStudent.userId);
    expect(recentRow).toBeTruthy();

    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(
        new Response(JSON.stringify({ id: "re_rem_1" }), { status: 200 }),
      );

    const emailEnv = { ...PREVIEW_ENV, RESEND_API_KEY: "re_live_test" };
    const firstRun = await app.request(
      "/api/admin/plan-reminders/run",
      { method: "POST", headers: { Cookie: adminCookie } },
      emailEnv,
    );
    expect(firstRun.status).toBe(200);
    const firstJson = (await firstRun.json()) as {
      data: {
        candidates: number;
        sent: number;
        skipped: number;
        failed: number;
      };
    };
    expect(firstJson.data).toEqual({
      candidates: 1,
      sent: 1,
      skipped: 0,
      failed: 0,
    });
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    const [, init] = fetchSpy.mock.calls[0]!;
    expect(String(init?.body)).toContain("due.reminder@example.com");

    // Second run finds 0 candidates because planReminderSentAt is now set.
    const secondRun = await runPlanReminders(
      getPreviewPrismaClient(),
      emailEnv,
    );
    expect(secondRun).toEqual({
      candidates: 0,
      sent: 0,
      skipped: 0,
      failed: 0,
    });
  });
});
