import { describe, expect, it } from "vitest";
import { injectPageMeta } from "@devashish/shared";
import { app } from "../../apps/api/src/index";
import {
  getAuthSecret,
  isLocalEnvironment,
} from "../../apps/api/src/lib/auth/better-auth";
import { getPreviewPrismaClient } from "../../apps/api/src/lib/preview/prisma-mock";
import { getPreviewStore } from "../../apps/api/src/lib/preview/seed-state";
import { resetRateLimitBuckets } from "../../apps/api/src/lib/security";
import { buildPageMeta } from "../../apps/api/src/lib/seo/page-meta";
import {
  activateEnrollmentTransaction,
  revokePaymentAccess,
} from "../../apps/api/src/routes/payments/activate-enrollment";

const PREVIEW_ENV = {
  LOCAL_PREVIEW_MODE: "true",
  PREVIEW_ADMIN_EMAIL: "admin@audit.local",
  PREVIEW_ADMIN_PASSWORD: "TestPassword@2026",
  APP_URL: "https://shop.example.com",
};

function seedPayment(opts: {
  orderId: string;
  status?: string;
  couponId?: string | null;
  metadataJson?: Record<string, unknown>;
}) {
  const store = getPreviewStore();
  const user = store.users.find((u) => u.role === "student")!;
  const pkg = store.packages[0]!;
  const now = new Date();
  const row = {
    id: crypto.randomUUID(),
    userId: user.id,
    packageId: pkg.id,
    razorpayOrderId: opts.orderId,
    razorpayPaymentId: null,
    razorpaySignature: null,
    amountPaise: 199900,
    currency: "INR",
    status: opts.status ?? "created",
    verifiedAt: null,
    refundedAt: null,
    metadataJson: opts.metadataJson ?? {},
    couponId: opts.couponId ?? null,
    createdAt: now,
    updatedAt: now,
  };
  store.payments.push(row);
  return { payment: row, userId: String(user.id), packageId: String(pkg.id) };
}

function seedCoupon(code: string) {
  const store = getPreviewStore();
  const now = new Date();
  const coupon = {
    id: crypto.randomUUID(),
    code,
    description: null,
    discountType: "percent",
    discountValue: 10,
    assignedUserId: null,
    packageId: null,
    maxRedemptions: 5,
    redemptionCount: 0,
    expiresAt: null,
    isActive: true,
    emailSentAt: null,
    createdBy: null,
    createdAt: now,
    updatedAt: now,
  };
  store.coupons.push(coupon);
  return coupon;
}

describe("payment activation (DATA-01 / PAY-01)", () => {
  it("is idempotent: repeated calls grant one enrollment and count the coupon once", async () => {
    const prisma = getPreviewPrismaClient();
    const coupon = seedCoupon("AUDITONCE");
    const { payment, userId } = seedPayment({
      orderId: "order_audit_idem",
      couponId: coupon.id,
    });
    // Make sure the user has no other active enrollment for this package.
    const store = getPreviewStore();
    store.enrollments = store.enrollments.filter((e) => e.userId !== userId);

    const first = await activateEnrollmentTransaction(prisma, {
      razorpayOrderId: "order_audit_idem",
      razorpayPaymentId: "pay_audit_idem",
    });
    const second = await activateEnrollmentTransaction(prisma, {
      razorpayOrderId: "order_audit_idem",
      razorpayPaymentId: "pay_audit_idem",
    });

    expect(first.newlyActivated).toBe(true);
    expect(second.newlyActivated).toBe(false);
    expect(second.enrollmentId).toBe(first.enrollmentId);

    const linked = getPreviewStore().enrollments.filter(
      (e) => e.paymentId === payment.id,
    );
    expect(linked).toHaveLength(1);
    const updated = getPreviewStore().payments.find(
      (p) => p.id === payment.id,
    )!;
    expect(updated.status).toBe("captured");
    expect(
      (updated.metadataJson as Record<string, unknown>)
        .activation_enrollment_id,
    ).toBe(first.enrollmentId);
    expect(
      getPreviewStore().coupons.find((c) => c.id === coupon.id)!
        .redemptionCount,
    ).toBe(1);
  });

  it("repairs an activation interrupted after access was granted", async () => {
    const prisma = getPreviewPrismaClient();
    const { payment, userId, packageId } = seedPayment({
      orderId: "order_audit_interrupted",
    });
    const store = getPreviewStore();
    store.enrollments = store.enrollments.filter((e) => e.userId !== userId);
    // Simulate a crash after step 1: enrollment exists, payment still "created".
    store.enrollments.push({
      id: "enr-interrupted",
      userId,
      packageId,
      paymentId: payment.id,
      status: "active",
      startsAt: new Date(),
      expiresAt: null,
      grantedBy: null,
      notes: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const result = await activateEnrollmentTransaction(prisma, {
      razorpayOrderId: "order_audit_interrupted",
      razorpayPaymentId: "pay_audit_interrupted",
    });
    expect(result.enrollmentId).toBe("enr-interrupted");
    expect(
      getPreviewStore().enrollments.filter((e) => e.paymentId === payment.id),
    ).toHaveLength(1);
    expect(
      getPreviewStore().payments.find((p) => p.id === payment.id)!.status,
    ).toBe("captured");
  });

  it("does not re-count the coupon for payments captured by the previous implementation", async () => {
    const prisma = getPreviewPrismaClient();
    const coupon = seedCoupon("AUDITLEGACY");
    coupon.redemptionCount = 1; // already counted by the old code
    const { payment, userId, packageId } = seedPayment({
      orderId: "order_audit_legacy",
      status: "captured",
      couponId: coupon.id,
    });
    getPreviewStore().enrollments.push({
      id: "enr-legacy",
      userId,
      packageId,
      paymentId: payment.id,
      status: "active",
      startsAt: new Date(),
      expiresAt: null,
      grantedBy: null,
      notes: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const result = await activateEnrollmentTransaction(prisma, {
      razorpayOrderId: "order_audit_legacy",
      razorpayPaymentId: "pay_audit_legacy",
    });
    expect(result.newlyActivated).toBe(false);
    expect(
      getPreviewStore().coupons.find((c) => c.id === coupon.id)!
        .redemptionCount,
    ).toBe(1);
  });

  it("refuses to activate a refunded payment and revokes access on refund", async () => {
    const prisma = getPreviewPrismaClient();
    const { payment, userId } = seedPayment({ orderId: "order_audit_refund" });
    getPreviewStore().enrollments = getPreviewStore().enrollments.filter(
      (e) => e.userId !== userId,
    );
    const { enrollmentId } = await activateEnrollmentTransaction(prisma, {
      razorpayOrderId: "order_audit_refund",
      razorpayPaymentId: "pay_audit_refund",
    });

    await revokePaymentAccess(prisma, String(payment.id));
    await revokePaymentAccess(prisma, String(payment.id)); // idempotent

    const store = getPreviewStore();
    expect(store.enrollments.find((e) => e.id === enrollmentId)!.status).toBe(
      "revoked",
    );
    expect(store.payments.find((p) => p.id === payment.id)!.status).toBe(
      "refunded",
    );
    await expect(
      activateEnrollmentTransaction(prisma, {
        razorpayOrderId: "order_audit_refund",
        razorpayPaymentId: "pay_audit_refund",
      }),
    ).rejects.toThrow(/refunded/);
  });
});

describe("auth secret (SEC-01)", () => {
  it("fails closed outside localhost when the secret is missing or short", () => {
    const prod = { APP_URL: "https://shop.example.com" };
    expect(isLocalEnvironment(prod)).toBe(false);
    expect(() => getAuthSecret(prod)).toThrow(/BETTER_AUTH_SECRET/);
    expect(() =>
      getAuthSecret({ ...prod, BETTER_AUTH_SECRET: "too-short" }),
    ).toThrow();
    const strong = "x".repeat(40);
    expect(getAuthSecret({ ...prod, BETTER_AUTH_SECRET: strong })).toBe(strong);
  });

  it("allows a development fallback only on localhost", () => {
    const local = {
      APP_URL: "http://localhost:5173",
      API_URL: "http://localhost:8787",
    };
    expect(isLocalEnvironment(local)).toBe(true);
    expect(getAuthSecret(local).length).toBeGreaterThanOrEqual(32);
  });
});

describe("HTTP hardening (SEC-03 / SEC-04 / SEC-09)", () => {
  it("sends security headers and a strict CSP on API responses", async () => {
    const res = await app.request("/api/health", {}, {});
    expect(res.headers.get("strict-transport-security")).toContain("max-age=");
    expect(res.headers.get("x-frame-options")).toBe("DENY");
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
    expect(res.headers.get("content-security-policy")).toContain(
      "default-src 'none'",
    );
  });

  it("does not reflect unknown origins in CORS", async () => {
    const res = await app.request(
      "/api/health",
      { headers: { Origin: "https://evil.example.com" } },
      { APP_URL: "https://shop.example.com" },
    );
    expect(res.headers.get("access-control-allow-origin")).toBeNull();
  });

  it("rate limits public form submissions per client", async () => {
    resetRateLimitBuckets();
    const statuses: number[] = [];
    for (let i = 0; i < 7; i++) {
      const res = await app.request(
        "/api/enquiries",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "cf-connecting-ip": "203.0.113.9",
          },
          body: "{}",
        },
        {},
      );
      statuses.push(res.status);
    }
    expect(statuses.slice(0, 5).every((s) => s !== 429)).toBe(true);
    expect(statuses.slice(5)).toEqual([429, 429]);
  });

  it("ignores a spoofed client IP header that lacks the proxy secret", async () => {
    resetRateLimitBuckets();
    const statuses: number[] = [];
    for (let i = 0; i < 6; i++) {
      const res = await app.request(
        "/api/enquiries",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "cf-connecting-ip": "203.0.113.10",
            "x-dph-client-ip": `198.51.100.${i}`,
          },
          body: "{}",
        },
        { PROXY_SHARED_SECRET: "proxy-secret" },
      );
      statuses.push(res.status);
    }
    expect(statuses[5]).toBe(429);
  });

  it("rejects oversized JSON bodies", async () => {
    const res = await app.request(
      "/api/consultancy/events",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Content-Length": String(2 * 1024 * 1024),
        },
        body: "x".repeat(2 * 1024 * 1024),
      },
      {},
    );
    expect(res.status).toBe(413);
  });

  it("blocks anonymous access to any admin route, including unknown ones", async () => {
    const res = await app.request(
      "/api/admin/some-future-route",
      {},
      PREVIEW_ENV,
    );
    expect(res.status).toBe(401);
  });
});

describe("page metadata (SEO-01 / SEO-02)", () => {
  const env = { APP_URL: "https://shop.example.com" };

  it("gives the home page its own title, canonical URL and LocalBusiness data", async () => {
    const meta = await buildPageMeta(null, env, "/");
    expect(meta.status).toBe(200);
    expect(meta.title).toContain("Industrial Fragrance Manufacturer");
    expect(meta.canonical).toBe("https://shop.example.com");
    expect(meta.jsonLd[0]?.["@type"]).toBe("LocalBusiness");
  });

  it("returns 404 for unknown URLs and noindex for account pages", async () => {
    const missing = await buildPageMeta(null, env, "/no-such-page");
    expect(missing.status).toBe(404);
    expect(missing.robots).toContain("noindex");
    const login = await buildPageMeta(null, env, "/consultancy/login");
    expect(login.robots).toBe("noindex, nofollow");
    expect(login.canonical).toBeNull();
  });

  it("builds product metadata from the catalogue and 404s unknown products", async () => {
    const prisma = getPreviewPrismaClient();
    const product = getPreviewStore().products.find(
      (p) => p.status === "published",
    )!;
    const meta = await buildPageMeta(prisma, env, `/products/${product.slug}`);
    expect(meta.status).toBe(200);
    expect(meta.title).toContain(String(product.name));
    expect(meta.jsonLd.some((b) => b["@type"] === "Product")).toBe(true);

    const unknown = await buildPageMeta(prisma, env, "/products/not-a-product");
    expect(unknown.status).toBe(404);
  });

  it("injects metadata into the SPA shell safely", async () => {
    const shell = new Response(
      '<html><head><title>Old</title><meta name="description" content="old" /></head><body></body></html>',
      { headers: { "Content-Type": "text/html" } },
    );
    const meta = await buildPageMeta(null, env, "/");
    meta.title = 'Fragrance </title><script>alert(1)</script> "quoted"';
    const out = await injectPageMeta(shell, meta);
    const html = await out.text();
    expect(html).not.toContain("<script>alert(1)</script>");
    expect(html).toContain('rel="canonical"');
    expect(html).toContain("application/ld+json");
  });
});

describe("edge login redirect (UX-07)", () => {
  it("redirects logged-out visitors away from protected pages only", async () => {
    const { loginRedirectFor } = await import("@devashish/shared");
    expect(loginRedirectFor("/consultancy/dashboard/suppliers", null)).toBe(
      "/consultancy/login?next=%2Fconsultancy%2Fdashboard%2Fsuppliers",
    );
    expect(loginRedirectFor("/admin", "")).toBe("/admin/login?next=%2Fadmin");
    expect(loginRedirectFor("/admin/login", null)).toBeNull();
    expect(loginRedirectFor("/products", null)).toBeNull();
    expect(
      loginRedirectFor(
        "/admin",
        "theme=1; __Secure-better-auth.session_token=abc",
      ),
    ).toBeNull();
  });
});

describe("WordPress redirects (SEO-04)", () => {
  it("maps legacy URLs and never redirects a current URL to itself", async () => {
    const { legacyRedirectFor } = await import("@devashish/shared");
    expect(legacyRedirectFor("/product/dev-sandal-perfume/")).toBe(
      "/products/dev-sandal",
    );
    expect(legacyRedirectFor("/about/")).toBe("/about");
    for (const current of ["/about", "/contact", "/products", "/"]) {
      expect(legacyRedirectFor(current)).toBeNull();
    }
  });
});
