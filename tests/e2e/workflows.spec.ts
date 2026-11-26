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
});
