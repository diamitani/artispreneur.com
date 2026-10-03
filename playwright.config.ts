import { defineConfig, devices } from "@playwright/test";

/**
 * Playwright E2E (game plan 4.2 item 5).
 *
 * - `npm run test:e2e` runs the smoke suite against a local production build
 *   (`npm run build && npm run start` is started automatically), or against
 *   PLAYWRIGHT_BASE_URL when set (e.g. a Vercel preview deployment).
 * - The authenticated signup → intake → first deliverable → checkout flow
 *   lives in tests/e2e/authenticated-flow.spec.ts (currently skipped: it needs
 *   TEST_SUPABASE_* and STRIPE_TEST_SECRET_KEY in CI secrets — Patrick's move).
 */
export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL || "http://localhost:3000",
    trace: "on-first-retry",
  },
  webServer: process.env.PLAYWRIGHT_BASE_URL
    ? undefined
    : {
        command: "npm run start",
        url: "http://localhost:3000/api/health",
        reuseExistingServer: !process.env.CI,
        timeout: 120 * 1000,
        env: {
          NEXT_PUBLIC_SUPABASE_URL: "https://placeholder.supabase.co",
          NEXT_PUBLIC_SUPABASE_ANON_KEY: "placeholder",
        },
      },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
});
