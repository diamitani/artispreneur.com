import { test, expect } from "@playwright/test";

/**
 * Public smoke suite — no auth, no secrets. Runs in CI on every push to main
 * against a production build with stub env (the app degrades gracefully;
 * see lib/env.ts).
 */

test("homepage loads with hero", async ({ page }) => {
  const res = await page.goto("/");
  expect(res?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

test("investors presentation loads without login", async ({ page }) => {
  const res = await page.goto("/investors");
  expect(res?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("button", { name: "Next" })).toBeVisible();
});

test("pricing page loads", async ({ page }) => {
  const res = await page.goto("/pricing");
  expect(res?.status()).toBe(200);
  // Pricing sections use h2 headings (SectionHeading component).
  await expect(page.getByRole("heading", { level: 2 }).first()).toBeVisible();
});

test("directory page loads", async ({ page }) => {
  const res = await page.goto("/directory");
  expect(res?.status()).toBe(200);
});

test("health endpoint reports ok", async ({ request }) => {
  const res = await request.get("/api/health");
  expect(res.status()).toBe(200);
  const body = await res.json();
  expect(body.ok).toBe(true);
});

test("directory API degrades gracefully without secrets", async ({
  request,
}) => {
  const res = await request.get("/api/directory?limit=2");
  // 200 with the public tier on a configured env; 503 with a clear message
  // on stub env. Either way: no 500, no stack trace, no leaked contacts.
  expect([200, 503]).toContain(res.status());
  if (res.status() === 200) {
    const body = await res.json();
    expect(body.tier_applied).toBe("public");
    for (const row of body.results ?? []) {
      expect(row.email).toBeUndefined();
      expect(row.phone).toBeUndefined();
    }
  }
});
