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

  test("Consultancy page renders all dynamic vendor types, checkboxes, and submits consultancy checklist", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    await page.goto("/consultancy");
    await expect(
      page.getByRole("heading", { name: "Perfumery House" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Packaging Wala" }),
    ).toBeVisible();
    await expect(page.getByRole("heading", { name: "Coating" })).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Bamboo Sticks" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Social Media Handler" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Website Developer" }),
    ).toBeVisible();

    // Select a service from the category cards -> updates checkbox in form
    const websiteCard = page
      .locator("div.surface-card, div")
      .filter({ has: page.getByRole("heading", { name: "Website Developer" }) })
      .first();
    await expect(websiteCard).toBeVisible();
    await page
      .getByRole("button", { name: /Select Service/i })
      .first()
      .click();

    await page.getByLabel(/Your City & State/i).fill("Indore, MP");
    await page.getByLabel(/Your Full Name/i).fill("Test Founder");
    await page.getByLabel(/Phone \/ WhatsApp Number/i).fill("+91 98260 54321");

    await page
      .getByRole("button", { name: /Submit Consultancy Request/i })
      .click();

    await expect(page.getByText(/Reference:\s*DPH-C-/i)).toBeVisible();
    expect(errors).toEqual([]);
  });
});
