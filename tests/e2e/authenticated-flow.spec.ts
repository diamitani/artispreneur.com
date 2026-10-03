import { test } from "@playwright/test";

/**
 * Authenticated core loop (game plan 4.2 item 5):
 *   signup → intake → first deliverable saved → checkout started
 *
 * SKIPPED until CI has real test backends:
 *   - TEST_SUPABASE_URL + TEST_SUPABASE_ANON_KEY + TEST_SUPABASE_SERVICE_ROLE_KEY
 *     (a dedicated throwaway Supabase project with migrations 001–020 applied)
 *   - STRIPE_TEST_SECRET_KEY + a test-price All-Access product
 *   - AI_GATEWAY_API_KEY (or mock the AI endpoints)
 *
 * Un-skip by removing `.skip` below and providing the secrets above as
 * GitHub Actions secrets. The smoke suite (smoke.spec.ts) already runs
 * on every push without any secrets.
 */
test.skip("signup → intake → first deliverable → checkout", async () => {
  // 1. Sign up with a unique test email; expect a workspace redirect.
  // 2. Complete the intake questionnaire; expect a free roadmap.
  // 3. Open a desk and run one skill; expect a saved deliverable.
  // 4. Start All-Access checkout; expect a Stripe test-mode session URL.
});
