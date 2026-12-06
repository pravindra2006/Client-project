import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  buildWhatsAppLink,
  computeGstPrices,
  enquiryFormSchema,
  formatInr,
  loginSchema,
  parseCsvRecords,
  productFilterSchema,
  registerSchema,
  sanitizeCsvCell,
  sanitizeRedirectPath,
  toCsv,
  toSlug,
} from "@devashish/shared";
import { app } from "../../apps/api/src/index";
import {
  createSignedR2Token,
  resetRateLimitBuckets,
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
  verifySignedR2Token,
} from "../../apps/api/src/lib/security";

async function hmacHex(payload: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(payload),
  );
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

describe("Shared Validators, Utils & Design Tokens", () => {
  it("keeps all Master Guide Section 4.1 color tokens in apps/web/src/index.css", () => {
    const css = fs
      .readFileSync(
        path.resolve(process.cwd(), "apps/web/src/index.css"),
        "utf8",
      )
      .toLowerCase();
    expect(css).toContain("--bg-ivory: #fdfcf9;");
    expect(css).toContain("--bg-surface: #ffffff;");
    expect(css).toContain("--text-charcoal: #1e293b;");
    expect(css).toContain("--accent-champagne: #8c6d3f;");
    expect(css).toContain("--accent-champagne-soft: #f5f0e6;");
    expect(css).toContain("--consultancy-indigo: #1e3a5f;");
    expect(css).toContain("--status-locked: #991b1b;");
  });

  it("validates auth, product filters, enquiries, CSV, and WhatsApp links", () => {
    expect(
      loginSchema.safeParse({ email: "a@b.com", password: "password123" })
        .success,
    ).toBe(true);
    expect(
      registerSchema.safeParse({
        fullName: "Aarav",
        email: "a@b.com",
        phone: "9876543210",
        password: "Password123!",
        confirmPassword: "Mismatch",
      }).success,
    ).toBe(false);
    expect(sanitizeRedirectPath("https://evil.com")).toBe(
      "/consultancy/dashboard",
    );
    expect(productFilterSchema.parse({ page: "2" }).page).toBe(2);
    expect(
      enquiryFormSchema.safeParse({
        name: "Raj",
        companyName: "Shree Agarbatti",
        businessType: "Agarbatti Manufacturer",
        email: "raj@example.com",
        phone: "9876543210",
      }).success,
    ).toBe(true);

    const wa = buildWhatsAppLink("+91 75668 06680", {
      product: { name: "Mumtaz Mogra", sku: "DPH-01", moq: "25 kg" },
    });
    expect(decodeURIComponent(wa!)).toContain("SKU: DPH-01");

    const csv = toCsv(["sku", "name"], [["DPH-1", 'Mogra, "Gold"']]);
    expect(parseCsvRecords(csv)[0]?.name).toBe('Mogra, "Gold"');

    // Shared formatters, slugifier, and CSV formula injection protection
    expect(toSlug("Sandal & Rose Special")).toBe("sandal-and-rose-special");
    expect(formatInr(1200)).toBe("₹1,200");
    expect(computeGstPrices(1000)).toEqual({ exclGst: 1000, inclGst: 1180 });
    expect(sanitizeCsvCell("=CMD('calc')")).toBe("'=CMD('calc')");
    expect(sanitizeCsvCell("+1234")).toBe("'+1234");
  });
});

describe("Cloudflare Worker Hono API, Razorpay & R2 60s Signed Tokens", () => {
  it("verifies Razorpay Web Crypto HMAC-SHA256 signatures and rejects tampering", async () => {
    const secret = "rzp_secret_abc";
    const sig = await hmacHex("order_1|pay_1", secret);
    expect(
      await verifyRazorpayPaymentSignature({
        orderId: "order_1",
        paymentId: "pay_1",
        signature: sig,
        secret,
      }),
    ).toBe(true);
    expect(
      await verifyRazorpayPaymentSignature({
        orderId: "order_tampered",
        paymentId: "pay_1",
        signature: sig,
        secret,
      }),
    ).toBe(false);

    const body = JSON.stringify({ event: "payment.captured" });
    const whSig = await hmacHex(body, "wh_secret");
    expect(
      await verifyRazorpayWebhookSignature({
        rawBody: body,
        signature: whSig,
        webhookSecret: "wh_secret",
      }),
    ).toBe(true);
  });

  it("issues and verifies 60-second R2 signed tokens and rejects expired/tampered tokens", async () => {
    const secret = "r2_signing_secret_32_characters_ok";
    const token = await createSignedR2Token({
      key: "pdfs/module-01.pdf",
      userId: "user-123",
      secret,
      ttlSeconds: 60,
    });
    const decoded = await verifySignedR2Token(token, secret);
    expect(decoded?.key).toBe("pdfs/module-01.pdf");
    expect(decoded?.userId).toBe("user-123");

    expect(await verifySignedR2Token(`${token}x`, secret)).toBeNull();

    const expired = await createSignedR2Token({
      key: "pdfs/module-01.pdf",
      userId: "user-123",
      secret,
      ttlSeconds: -10,
    });
    expect(await verifySignedR2Token(expired, secret)).toBeNull();
  });

  it("serves health, CMS, products, packages, SEO, honeypot, rate-limit, and fails closed on LMS/Admin", async () => {
    resetRateLimitBuckets();

    const health = await app.request("/api/health", {}, {});
    expect(health.status).toBe(200);
    const healthJson = await health.json();
    expect(healthJson.data.runtime).toBe("cloudflare-workers");

    const home = await app.request("/api/cms/home", {}, {});
    expect(home.status).toBe(200);

    const prods = await app.request("/api/products?q=sandal", {}, {});
    expect(prods.status).toBe(200);

    const pkgs = await app.request("/api/packages", {}, {});
    expect(pkgs.status).toBe(200);

    const previewPkgs = await app.request(
      "/api/packages",
      {},
      { LOCAL_PREVIEW_MODE: "true" },
    );
    expect(previewPkgs.status).toBe(200);
    const previewPkgsText = await previewPkgs.text();
    expect(previewPkgsText).toContain("Pro Growth & D2C Brand Bundle");
    expect(previewPkgsText).toContain("Agarbatti Business Complete Bundle");
    expect(previewPkgsText).toContain("consultancyConfig");
    expect(previewPkgsText).toContain("•••••");
    expect(previewPkgsText).not.toContain("@devashishperfumery");

    const previewShell = await app.request(
      "/api/cms/shell",
      {},
      { LOCAL_PREVIEW_MODE: "true" },
    );
    expect(previewShell.status).toBe(200);
    expect(await previewShell.text()).toContain("consultancyConfig");

    const spam = await app.request(
      "/api/enquiries",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "cf-connecting-ip": "1.1.1.1",
        },
        body: JSON.stringify({
          name: "Bot",
          companyName: "Bot Co",
          businessType: "Other",
          email: "bot@example.com",
          phone: "9876543210",
          website: "http://spam.test",
        }),
      },
      {},
    );
    expect(spam.status).toBe(400);

    const lms = await app.request("/api/lms/modules", {}, {});
    expect(lms.status).toBe(401);

    const suppliers = await app.request("/api/lms/suppliers", {}, {});
    expect(suppliers.status).toBe(401);

    const admin = await app.request("/api/admin/overview", {}, {});
    expect(admin.status).toBe(401);

    const adminConsultancy = await app.request(
      "/api/admin/consultancy",
      {
        method: "POST",
        body: JSON.stringify({ entity: "consultancy_config", config: {} }),
      },
      {},
    );
    expect(adminConsultancy.status).toBe(401);

    const adminConsultancyDel = await app.request(
      "/api/admin/consultancy?entity=supplier&id=test",
      { method: "DELETE" },
      {},
    );
    expect(adminConsultancyDel.status).toBe(401);

    const robotsRes = await app.request("/robots.txt", {}, {});
    const robotsTxt = await robotsRes.text();
    expect(robotsTxt).toContain("Disallow: /admin");
    expect(robotsTxt).toContain("Disallow: /consultancy/dashboard");

    const sitemapRes = await app.request("/sitemap.xml", {}, {});
    expect(await sitemapRes.text()).toContain("/consultancy/packages");
  });

  it("includes Prisma schema models for Better Auth + all 22 domain tables", () => {
    const schema = fs.readFileSync(
      path.resolve(process.cwd(), "apps/api/prisma/schema.prisma"),
      "utf8",
    );
    for (const model of [
      "model User",
      "model Session",
      "model SiteSetting",
      "model HomepageSection",
      "model Product",
      "model Enquiry",
      "model Package",
      "model Module",
      "model Lesson",
      "model Payment",
      "model WebhookEvent",
      "model Enrollment",
      "model ActivityLog",
    ]) {
      expect(schema).toContain(model);
    }
  });

  it("authenticates local preview admin via signed cookie while failing closed without login and supports product image upload", async () => {
    const previewEnv = {
      LOCAL_PREVIEW_MODE: "true",
      PREVIEW_ADMIN_EMAIL: "admin@test.local",
      PREVIEW_ADMIN_PASSWORD: "TestPassword@2026",
    };

    const unauthOverview = await app.request(
      "/api/admin/overview",
      {},
      previewEnv,
    );
    expect(unauthOverview.status).toBe(401);

    const badLogin = await app.request(
      "/api/auth/sign-in/email",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "admin@test.local",
          password: "wrong-password",
        }),
      },
      previewEnv,
    );
    expect(badLogin.status).toBe(401);

    const goodLogin = await app.request(
      "/api/auth/sign-in/email",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: "admin@test.local",
          password: "TestPassword@2026",
        }),
      },
      previewEnv,
    );
    expect(goodLogin.status).toBe(200);
    const setCookie = goodLogin.headers.get("set-cookie") ?? "";
    expect(setCookie).toContain("dph_preview_admin=");
    const cookieHeader = setCookie.split(";")[0] ?? "";

    const adminOverview = await app.request(
      "/api/admin/overview",
      { headers: { Cookie: cookieHeader } },
      previewEnv,
    );
    expect(adminOverview.status).toBe(200);
    const overviewJson = (await adminOverview.json()) as {
      data: { totalProducts: number };
    };
    expect(overviewJson.data.totalProducts).toBeGreaterThan(100);

    const fd = new FormData();
    fd.append(
      "file",
      new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], "bottle-4x5.png", {
        type: "image/png",
      }),
    );
    fd.append("bucket", "public");

    const uploadRes = await app.request(
      "/api/admin/storage/upload",
      {
        method: "POST",
        headers: { Cookie: cookieHeader },
        body: fd,
      },
      previewEnv,
    );
    expect(uploadRes.status).toBe(201);
    const uploaded = (await uploadRes.json()) as {
      data: { publicUrl: string | null };
    };
    expect(uploaded.data.publicUrl).toMatch(/^\/api\/storage\/public\//);

    const fetchedMedia = await app.request(
      uploaded.data.publicUrl!,
      {},
      previewEnv,
    );
    expect(fetchedMedia.status).toBe(200);
    expect(fetchedMedia.headers.get("content-type")).toBe("image/png");

    // B2B Partner sign-up on main site unlocks Partner Portal (/api/student/me) while blocked from /api/admin/*
    const regRes = await app.request(
      "/api/auth/sign-up/email",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: "Rohan Mehta",
          email: "rohan@jaipursugandh.in",
          password: "PartnerPassword@123",
          phone: "9829012345",
          companyName: "Jaipur Sugandh Trading",
        }),
      },
      previewEnv,
    );
    expect(regRes.status).toBe(200);
    const partnerCookie =
      (regRes.headers.get("set-cookie") ?? "").split(";")[0] ?? "";
    expect(partnerCookie).toContain("dph_preview_admin=");

    const partnerMe = await app.request(
      "/api/student/me",
      { headers: { Cookie: partnerCookie } },
      previewEnv,
    );
    expect(partnerMe.status).toBe(200);

    const forbiddenAdmin = await app.request(
      "/api/admin/overview",
      { headers: { Cookie: partnerCookie } },
      previewEnv,
    );
    expect(forbiddenAdmin.status).toBe(403);

    // Admin HTTP-method split routes (PUT /cms, PATCH /enquiries, GET CSV, PATCH /users self-lockout guard)
    const cmsGet = await app.request(
      "/api/admin/cms",
      { headers: { Cookie: cookieHeader } },
      previewEnv,
    );
    expect(cmsGet.status).toBe(200);

    const enqGet = await app.request(
      "/api/admin/enquiries",
      { headers: { Cookie: cookieHeader } },
      previewEnv,
    );
    const enqJson = (await enqGet.json()) as {
      data: { enquiries: Array<{ id: string }> };
    };
    const enqId = enqJson.data.enquiries[0]?.id;
    expect(enqId).toBeTruthy();

    const enqPatch = await app.request(
      "/api/admin/enquiries",
      {
        method: "PATCH",
        headers: {
          Cookie: cookieHeader,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          id: enqId,
          status: "quoted",
          internalNotes: "Proforma sent",
        }),
      },
      previewEnv,
    );
    expect(enqPatch.status).toBe(200);

    const enqCsv = await app.request(
      "/api/admin/enquiries?format=csv",
      { headers: { Cookie: cookieHeader } },
      previewEnv,
    );
    expect(enqCsv.status).toBe(200);
    expect(await enqCsv.text()).toContain("Proforma sent");

    const usersGet = await app.request(
      "/api/admin/users",
      { headers: { Cookie: cookieHeader } },
      previewEnv,
    );
    const usersJson = (await usersGet.json()) as {
      data: {
        users: Array<{ id: string; role: string; signInMethod: string }>;
        stats: { totalUsers: number };
      };
    };
    expect(usersJson.data.stats.totalUsers).toBe(usersJson.data.users.length);
    expect(
      usersJson.data.users.every((u) => typeof u.signInMethod === "string"),
    ).toBe(true);
    const superAdmin = usersJson.data.users.find(
      (u) => u.role === "super_admin",
    );
    expect(superAdmin).toBeTruthy();

    const selfDemote = await app.request(
      "/api/admin/users",
      {
        method: "PATCH",
        headers: {
          Cookie: cookieHeader,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          userId: superAdmin!.id,
          role: "student",
        }),
      },
      previewEnv,
    );
    expect(selfDemote.status).toBe(400);

    // Supplier creation succeeds with only compulsory fields (Name, Phone, Category, City, State)
    const vendorMissingRequired = await app.request(
      "/api/admin/consultancy",
      {
        method: "POST",
        headers: {
          Cookie: cookieHeader,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          entity: "supplier",
          supplierName: "Incomplete Vendor",
          category: "Perfume & Attar Suppliers",
        }),
      },
      previewEnv,
    );
    expect(vendorMissingRequired.status).toBe(400);

    const vendorCreated = await app.request(
      "/api/admin/consultancy",
      {
        method: "POST",
        headers: {
          Cookie: cookieHeader,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          entity: "supplier",
          supplierName: "Malwa Essential Traders",
          phone: "+91 98260 11223",
          category: "Perfume & Attar Suppliers",
          city: "Indore",
          state: "Madhya Pradesh",
          instagramHandle: null,
          youtubeHandle: null,
          websiteUrl: null,
          email: null,
        }),
      },
      previewEnv,
    );
    expect(vendorCreated.status).toBe(201);

    // Dynamic Consultancy Page Builder: Admin can add categories, checkboxes, hide/remove sections, and receive consultancy leads
    const adminConsultancyGet = await app.request(
      "/api/admin/consultancy",
      { headers: { Cookie: cookieHeader } },
      previewEnv,
    );
    expect(adminConsultancyGet.status).toBe(200);
    const adminConsultancyData = (await adminConsultancyGet.json()) as {
      data: {
        consultancyConfig: {
          vendorCategories?: Array<{ id: string; name: string }>;
          services?: Array<{ id: string; title: string }>;
          sections?: Array<{ id: string; type: string; isVisible: boolean }>;
          formConfig?: {
            fields: Array<{ id: string; key: string; type: string }>;
          };
        };
      };
    };
    const baseCfg = adminConsultancyData.data.consultancyConfig;
    expect(baseCfg.vendorCategories?.length).toBeGreaterThanOrEqual(6);
    expect(baseCfg.services?.length).toBeGreaterThanOrEqual(4);
    expect(baseCfg.sections?.length).toBeGreaterThanOrEqual(5);
    expect(
      baseCfg.formConfig?.fields.some((f) => f.type === "checkbox_group"),
    ).toBe(true);

    const updatedConfig = {
      ...baseCfg,
      vendorCategories: [
        ...(baseCfg.vendorCategories ?? []),
        {
          id: "cat-custom-test",
          name: "Custom R&D Lab",
          shortTag: "R&D Lab",
          description: "Bespoke formulation lab",
          icon: "sparkles",
          isVisible: true,
          sortOrder: 99,
        },
      ],
      services: [
        ...(baseCfg.services ?? []),
        {
          id: "srv-custom-test",
          title: "Custom Fragrance Stability Lab",
          category: "Custom R&D Lab",
          priceLabel: "Starts ₹7,500",
          description: "Lab stability & burn-rate testing",
          icon: "sparkles",
          addToFormChecklist: true,
          isVisible: true,
          sortOrder: 99,
        },
      ],
      sections: (baseCfg.sections ?? []).filter((s) => s.type !== "faq"),
      formConfig: {
        ...(baseCfg.formConfig ?? { fields: [] }),
        fields: [
          ...(baseCfg.formConfig?.fields ?? []),
          {
            id: "fld-custom-cb",
            key: "need_sample_pack",
            label: "Need Sample Trial Pack?",
            type: "checkbox",
            required: false,
            width: "full",
            isVisible: true,
            sortOrder: 99,
          },
        ],
      },
    };

    const saveCfgRes = await app.request(
      "/api/admin/consultancy",
      {
        method: "POST",
        headers: {
          Cookie: cookieHeader,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          entity: "consultancy_config",
          config: updatedConfig,
        }),
      },
      previewEnv,
    );
    expect(saveCfgRes.status).toBe(200);

    const publicAfterEdit = await app.request("/api/packages", {}, previewEnv);
    expect(publicAfterEdit.status).toBe(200);
    const publicJson = (await publicAfterEdit.json()) as {
      data: {
        consultancyConfig: {
          vendorCategories: Array<{ id: string }>;
          services: Array<{ id: string }>;
          sections: Array<{ type: string }>;
          formConfig: { fields: Array<{ id: string }> };
        };
      };
    };
    expect(
      publicJson.data.consultancyConfig.vendorCategories.some(
        (c) => c.id === "cat-custom-test",
      ),
    ).toBe(true);
    expect(
      publicJson.data.consultancyConfig.services.some(
        (s) => s.id === "srv-custom-test",
      ),
    ).toBe(true);
    expect(
      publicJson.data.consultancyConfig.sections.some((s) => s.type === "faq"),
    ).toBe(false);
    expect(
      publicJson.data.consultancyConfig.formConfig.fields.some(
        (f) => f.id === "fld-custom-cb",
      ),
    ).toBe(true);

    const leadRes = await app.request(
      "/api/packages/consultancy-request",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "cf-connecting-ip": "9.9.9.9",
        },
        body: JSON.stringify({
          name: "Ankit Verma",
          companyName: "Verma Aromatics",
          phone: "+91 98260 99887",
          city: "Indore",
          answers: [
            {
              fieldId: "fld-services",
              key: "services_needed",
              label: "Which Vendors & Services Do You Need?",
              type: "checkbox_group",
              value: [
                "Website Developer (Website Developer & E-Commerce)",
                "Coating (Coating & Dipping Services)",
              ],
            },
          ],
        }),
      },
      previewEnv,
    );
    expect(leadRes.status).toBe(201);
    const leadJson = (await leadRes.json()) as {
      data: { referenceCode: string };
    };
    expect(leadJson.data.referenceCode).toMatch(/^DPH-C-/);

    const leadsCheck = await app.request(
      "/api/admin/consultancy",
      { headers: { Cookie: cookieHeader } },
      previewEnv,
    );
    const leadsCheckJson = (await leadsCheck.json()) as {
      data: { consultancyLeads: Array<{ name: string }> };
    };
    expect(
      leadsCheckJson.data.consultancyLeads.some(
        (l) => l.name === "Ankit Verma",
      ),
    ).toBe(true);

    // =========================================================================
    // V2 Consultancy Ecosystem Integration Tests (Bootstrap, Match Preview,
    // Draft/Publish/Rollback CMS, Category Migration, CSV Import, CRM, Shortlist, Navigator, Analytics)
    // =========================================================================

    const unauthDraft = await app.request(
      "/api/consultancy/bootstrap?preview=draft",
      {},
      previewEnv,
    );
    expect(unauthDraft.status).toBe(403);

    const bootstrapRes = await app.request(
      "/api/consultancy/bootstrap",
      {},
      previewEnv,
    );
    expect(bootstrapRes.status).toBe(200);
    const bootstrapJson = (await bootstrapRes.json()) as {
      data: {
        publishedVersion: number;
        categories: Array<{ id: string; slug: string; name: string }>;
        totalVerifiedVendors: number;
      };
    };
    expect(bootstrapJson.data.publishedVersion).toBeGreaterThanOrEqual(1);
    expect(bootstrapJson.data.categories.length).toBeGreaterThanOrEqual(6);

    const firstCat = bootstrapJson.data.categories[0]!;

    const matchRes = await app.request(
      `/api/consultancy/match-preview?categoryIds=${encodeURIComponent(firstCat.id)}`,
      {},
      previewEnv,
    );
    expect(matchRes.status).toBe(200);
    const matchText = await matchRes.text();
    expect(matchText).toContain("contactLocked");
    expect(matchText).not.toContain("+91 75668 06680");
    expect(matchText).not.toContain("info@devashishperfumeryhouse.com");

    const badLead = await app.request(
      "/api/consultancy/leads",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "cf-connecting-ip": "8.8.4.4",
        },
        body: JSON.stringify({
          name: "Bad Phone",
          phone: "123",
        }),
      },
      previewEnv,
    );
    expect(badLead.status).toBe(400);

    const leadV2Res = await app.request(
      "/api/consultancy/leads",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "cf-connecting-ip": "8.8.4.5",
        },
        body: JSON.stringify({
          name: "Priya Kapoor",
          phone: "+91 98261 77889",
          city: "Indore",
          businessStage: "Starting a New Brand",
          selectedCategoryIds: [firstCat.id],
          selectedCategoryNames: [firstCat.name],
          answers: [
            {
              fieldKey: "notes",
              fieldLabel: "Notes",
              fieldType: "textarea",
              valueJson: "Need 25 Kg fragrance trial",
            },
          ],
        }),
      },
      previewEnv,
    );
    expect(leadV2Res.status).toBe(201);
    const leadV2Json = (await leadV2Res.json()) as {
      data: { id: string; referenceCode: string };
    };
    expect(leadV2Json.data.referenceCode).toMatch(/^DPH-L-/);

    const migRes = await app.request(
      "/api/admin/studio/categories/migrate",
      { method: "POST", headers: { Cookie: cookieHeader } },
      previewEnv,
    );
    expect(migRes.status).toBe(200);
    const migJson = (await migRes.json()) as {
      data: {
        report: {
          totalProcessed: number;
          mappedCount: number;
          failedCount: number;
        };
      };
    };
    expect(migJson.data.report.totalProcessed).toBeGreaterThan(10);
    expect(migJson.data.report.failedCount).toBe(0);

    const csvImportRes = await app.request(
      "/api/admin/studio/vendors/import",
      {
        method: "POST",
        headers: {
          Cookie: cookieHeader,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          csvText:
            "supplierName,category,city,state,phone,supplySpecialty\nIndore Test Vendor,Coating & Dipping Services,Indore,Madhya Pradesh,+91 98260 12399,Dipping job-work\nBad Row,Coating & Dipping Services,Indore,MP,12,Invalid phone",
        }),
      },
      previewEnv,
    );
    expect(csvImportRes.status).toBe(200);
    const csvImportJson = (await csvImportRes.json()) as {
      data: { report: { importedCount: number; invalidRows: unknown[] } };
    };
    expect(csvImportJson.data.report.importedCount).toBe(1);
    expect(csvImportJson.data.report.invalidRows.length).toBe(1);

    const blocksGet = await app.request(
      "/api/admin/studio/blocks",
      { headers: { Cookie: cookieHeader } },
      previewEnv,
    );
    expect(blocksGet.status).toBe(200);
    const blocksJson = (await blocksGet.json()) as {
      data: {
        page: {
          draftVersion: number;
          publishedRevisionId: string;
          draftBlocksJson: Array<{
            id: string;
            type: string;
            title: string;
            isVisible: boolean;
            sortOrder: number;
          }>;
        };
      };
    };
    const v1RevId = blocksJson.data.page.publishedRevisionId;
    const staleSave = await app.request(
      "/api/admin/studio/blocks",
      {
        method: "PATCH",
        headers: {
          Cookie: cookieHeader,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          expectedDraftVersion: 999,
          blocksJson: blocksJson.data.page.draftBlocksJson,
        }),
      },
      previewEnv,
    );
    expect(staleSave.status).toBe(409);

    const pubRes = await app.request(
      "/api/admin/studio/blocks/publish",
      {
        method: "POST",
        headers: {
          Cookie: cookieHeader,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ changelog: "Test v2 publish" }),
      },
      previewEnv,
    );
    expect(pubRes.status).toBe(200);

    const rbRes = await app.request(
      "/api/admin/studio/blocks/rollback",
      {
        method: "POST",
        headers: {
          Cookie: cookieHeader,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ revisionId: v1RevId }),
      },
      previewEnv,
    );
    expect(rbRes.status).toBe(200);

    const quoteRes = await app.request(
      `/api/admin/studio/leads/${leadV2Json.data.id}/quotations`,
      {
        method: "POST",
        headers: {
          Cookie: cookieHeader,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: "Starter Aroma Kit",
          items: [{ description: "25 Kg Sample Lot", amountPaise: 1500000 }],
        }),
      },
      previewEnv,
    );
    expect(quoteRes.status).toBe(201);

    const portalOverview = await app.request(
      "/api/portal/overview",
      { headers: { Cookie: partnerCookie } },
      previewEnv,
    );
    expect(portalOverview.status).toBe(200);

    const navRes = await app.request(
      "/api/consultancy/navigator",
      {
        method: "POST",
        headers: {
          Cookie: partnerCookie,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          businessType: "Agarbatti & Dhoop Manufacturing",
          businessStage: "New Brand Launch Setup",
          investmentBudget: "₹1 Lakh – ₹5 Lakh",
          selectedCategoryIdsJson: [firstCat.id],
          currentStep: 5,
          complete: true,
        }),
      },
      previewEnv,
    );
    expect(navRes.status).toBe(200);

    const analyticsRes = await app.request(
      "/api/admin/studio/analytics",
      { headers: { Cookie: cookieHeader } },
      previewEnv,
    );
    expect(analyticsRes.status).toBe(200);
    const analyticsJson = (await analyticsRes.json()) as {
      data: { analytics: { totalLeads: number; quotedLeads: number } };
    };
    expect(analyticsJson.data.analytics.totalLeads).toBeGreaterThanOrEqual(1);
    expect(analyticsJson.data.analytics.quotedLeads).toBeGreaterThanOrEqual(1);

    // Tiered Package Access ("jitna paisa utna access + zero-to-end starter bundle")
    const pkgListRes = await app.request("/api/packages", {}, previewEnv);
    expect(pkgListRes.status).toBe(200);
    const pkgListJson = (await pkgListRes.json()) as {
      data: {
        packages: Array<{
          slug: string;
          unlockAllCategories?: boolean;
          includedCategoryNames?: string[];
          includeMarketingSocial?: boolean;
          allowCsvExport?: boolean;
        }>;
      };
    };
    const [tier1, tier2, tier3] = pkgListJson.data.packages;
    expect(tier1).toBeTruthy();
    expect(tier2).toBeTruthy();
    expect(tier3).toBeTruthy();
    expect(tier1?.unlockAllCategories).toBe(false);
    expect(tier1?.includeMarketingSocial).toBe(false);
    expect(tier1?.allowCsvExport).toBe(false);
    expect(tier1?.includedCategoryNames?.length ?? 0).toBeGreaterThanOrEqual(4);
    expect(tier2?.includedCategoryNames?.length ?? 0).toBeGreaterThanOrEqual(
      tier1?.includedCategoryNames?.length ?? 0,
    );
    expect(tier2?.includeMarketingSocial).toBe(true);
    expect(tier3?.unlockAllCategories).toBe(true);
  });
});
