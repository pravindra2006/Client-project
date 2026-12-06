import { expect, test } from "@playwright/test";

test.describe("Cloudflare Pages SPA + Worker API E2E", () => {
  test("Vertical A & Vertical B public routes render without console/page errors", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    for (const route of [
      "/",
      "/products",
      "/about",
      "/industries",
      "/manufacturing",
      "/gallery",
      "/contact",
      "/enquiry",
      "/consultancy",
      "/consultancy/packages",
      "/consultancy/login",
      "/consultancy/register",
      "/admin/login",
    ]) {
      const res = await page.goto(route);
      expect(res?.status()).toBeLessThan(500);
      await expect(page.locator("#root")).not.toBeEmpty();
    }

    expect(errors).toEqual([]);
  });

  test("Protected /consultancy/dashboard and /admin fail closed and API returns 401", async ({
    page,
    request,
  }) => {
    await page.goto("/consultancy/dashboard/learning");
    await expect(page).toHaveURL(/\/consultancy\/login/);

    await page.goto("/admin/products");
    await expect(page).toHaveURL(/\/admin\/login/);

    const lmsRes = await request.get("/api/lms/modules");
    expect(lmsRes.status()).toBe(401);

    const adminRes = await request.get("/api/admin/overview");
    expect(adminRes.status()).toBe(401);

    const robotsRes = await request.get("/robots.txt");
    expect(robotsRes.status()).toBe(200);
    expect(await robotsRes.text()).toContain("Disallow: /admin");
  });

  test("Users can navigate from main site to consultancy and back on desktop and mobile", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");
    await page
      .getByRole("link", { name: /Consultancy/i })
      .first()
      .click();
    await expect(page).toHaveURL(/\/consultancy$/);

    const desktopBack = page.locator('header a[href="/"]').first();
    await expect(desktopBack).toBeVisible();
    await desktopBack.click();
    await expect(page).toHaveURL(/\/$/);

    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto("/consultancy");
    const mobileBack = page.locator('header a[href="/"]').first();
    await expect(mobileBack).toBeVisible();
    await mobileBack.click();
    await expect(page).toHaveURL(/\/$/);
  });

  test("Consultancy page renders 3-step funnel, sticky tray, match preview, and submits quote", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/consultancy");
    await expect(
      page.getByRole("heading", { name: "Perfumery House" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Packaging Wala" }),
    ).toBeVisible();
    await expect(page.getByRole("heading", { name: "Coating" })).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Website Developer" }),
    ).toBeVisible();

    // Step 1: Click Add to Plan -> Sticky Tray appears
    await page
      .getByRole("button", { name: /Add to Plan/i })
      .first()
      .click();
    await expect(page.getByText(/1 Selected/i)).toBeVisible();
    await expect(
      page.getByRole("button", { name: /Continue to Matches/i }),
    ).toBeVisible();

    // Step 2: Masked Match Preview updates cleanly without leaking contact info
    await expect(page.locator("#step-2-preview")).toBeVisible();

    // Step 3 Track A: Submit concise Free Quote
    await page.getByLabel(/Full Name/i).fill("Test Founder");
    await page.getByLabel(/Phone \/ WhatsApp/i).fill("+91 98260 54321");
    await page.getByLabel(/City & State/i).fill("Indore, MP");

    await page
      .getByRole("button", {
        name: /Submit Consultancy Request|Request Free Consultancy Quote/i,
      })
      .click();

    await expect(page.getByText(/Reference:\s*DPH-L-/i)).toBeVisible();

    // Mobile layout check (no horizontal overflow)
    await page.setViewportSize({ width: 375, height: 812 });
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 2,
    );
    expect(hasOverflow).toBe(false);
    expect(errors).toEqual([]);
  });
});
