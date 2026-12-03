# J. Build Guide: hardening plan from the audit

Order: Phase, then Task `[N|A|P|O]`, then subtask, each with a "Done when". Within a phase the order is N, A, P, O. Check boxes as you go. Tests are inside each phase.

Rules for every task: work on a branch, add or extend a test in `tests/` first, keep `npm test` green, never edit `lib/rostr/agents.generated.ts` by hand, never apply a production migration (write the file; Patrick applies it), never commit secrets.

## PreD: decisions (Patrick only)

- [ ] **P1 [N]** Confirm whether `052_lock_down_anon_exposure.sql` was applied in production. Done when: answer recorded here. How: Supabase dashboard, run the verification query in the 052 header (it lists grants on `directory_listings_public`).
- [ ] **P2 [N]** Decide the fate of `/api/rostr/compress`, `/qa`, `/pop`: delete, or admin-only. Done when: decision recorded.
- [ ] **P3 [N]** Decide Connect and Economy: fix for real, or hide the routes and pages until Stripe Connect is ready. Done when: decision recorded.
- [ ] **P4 [A]** Decide the directory gate: signed-in users read contacts (current RLS) or only All-Access/$19.99 (entitlements). Done when: one rule chosen.
- [ ] **P5 [O]** Decide Cloudflare cutover timing and what to do with the two unexplained Workers and two paused Supabase projects.

## D1 Design

- [ ] **D1.1 [N]** Write the additive migration `054_connect_policies_fix.sql`: drop the `for all using (true)` policies on `connect_accounts` and `service_orders`, recreate as `to service_role`. Done when: file exists, uses `drop policy if exists`, and a SQL test asserts `anon` cannot select. Do not apply.
- [ ] **D1.2 [A]** Spec the Stripe webhook failure path: on handler error return 500 and delete the `stripe_events` row (or mark failed) so Stripe retries. Done when: spec lists each event type and expected behavior.
- [ ] **D1.3 [A]** Spec the directory gate per P4 (RLS change or route change). Done when: spec names the policy or route.
- [ ] **D1.4 [P]** Migration apply-order runbook: unique ordering for the 14 duplicate prefixes and which of the ~60 missing tables to apply first (049 stagecraft and 044 agent_files first because production is already erroring). Done when: runbook in `docs/22-runbook.md`.

## D2 Develop

### Necessities

- [ ] **D2.1 [N] Remove fake success states.**
  - [ ] Replace `app/(…)/economy/orders/confirmed/page.tsx` and `connect/storefront/[accountId]/success/page.tsx` so they retrieve the Stripe session server-side and show success only if `payment_status === "paid"`; otherwise an honest "not confirmed" state. Test: page with a made-up `session_id` does not render "Payment Successful". Done when: test passes.
  - [ ] Remove the `cs_test_mock_123` default (`app/economy/orders/confirmed/page.tsx:9`).
- [ ] **D2.2 [N] Remove mock payment responses.** In `app/api/connect/checkout/route.ts:53-58`, `connect/products`, and `economy/services/[id]/book`, return 503 with a plain message when `STRIPE_SECRET_KEY` is missing; never return `mockCheckoutUrl` or mock products. Require auth on checkout and verify `accountId` against `connect_accounts`. Test per route. Done when: no route returns 200 with mock data.
- [ ] **D2.3 [N] Per P2:** delete or admin-gate `app/api/rostr/compress/route.ts`, `qa/route.ts`, `pop/route.ts`; stop returning `err.message`. Done when: unauthenticated POST returns 401 or 404 and a test asserts it.
- [ ] **D2.4 [N]** Remove or label the `/api/paperclip/[...slug]` stub that returns `mock_placeholder`. Done when: it no longer reports a fake status.
- [ ] **D2.5 [N]** `/worth`: replace SAMPLE figures (`app/(marketing)/worth/page.tsx:85-115,239-248` (every figure is labeled SAMPLE and the FAQ discloses it, so it is honest but conflicts with the no-sample-content rule)) with an honest empty state; remove `public/demo-epk/luna-ray-epk.html` unless it is clearly labeled a sample in-page. Confirm whether Meriwether and Luh Kel examples on `/epks` are real artists with consent.

### Actions

- [ ] **D2.6 [A]** Implement D1.2: Stripe billing webhook (`app/api/billing/webhook/route.ts:469-477`). Test: a forced handler error returns 500 and a retry reprocesses. Done when: test passes.
- [ ] **D2.7 [A]** RevenueCat webhook (`revenuecat/route.ts:83`): remove the 9.99 default, map products by exact id not substring, and never downgrade a user whose active entitlement comes from Stripe. Done when: tests cover each case.
- [ ] **D2.8 [A]** Implement D1.3 directory gate.
- [ ] **D2.9 [A]** Wire `checkDraft` into chat save paths (`app/api/chat/route.ts`, save tools in `app/api/chat/tools.ts`). Done when: a chat save containing an unsourced number is flagged, with a test in `tests/claims.test.ts`.
- [ ] **D2.10 [A]** Make `gateDeliverable` fail closed when gate or slug is undefined (`app/api/chat/tools.ts:466`). Done when: test proves undefined slug refuses.
- [ ] **D2.11 [A]** Reconcile the 15 registry-internal "subscription_only" skills that are sold at $0: either price them or mark them registry-only and not listed. Done when: `tests/catalog-truth.test.ts` asserts listing matches registry.
- [ ] **D2.12 [A]** Replace raw `error.message` returns (25 sites) with generic messages plus server logs; make the 5 rethrowing catch blocks return JSON 500; use a timing-safe compare for the two cron secrets.
- [ ] **D2.13 [A]** Remove the `/economy`, `/connect`, `/admin`, `/learn`, `/academy/dashboard`, `/oauth` paths from search by adding robots disallow and metadata; add metadata and an auth gate to `/connect` and `/economy`.

### Process and hygiene

- [ ] **D2.14 [P]** Delete the 14 dead numbered duplicates (e.g. `app/api/chat/11-route.ts`, `lib/ai/2-user-key.ts`, `lib/rostr/12-text-worker.ts`). Verify with `grep` that nothing imports them, then `tsc`, lint, `npm test`.
- [ ] **D2.15 [P]** Add the 20 unchained test files to `npm test` and confirm CI runs them; fix `claude-plugins` generated output (`npm run claude-plugins:build`) so its test passes.
- [ ] **D2.16 [P]** Add a mock-data guard test: grep app routes for `mock`, `cs_test_mock`, `placeholder` response patterns and fail on new ones (extend rule 1 enforcement).
- [ ] **D2.17 [P]** Update `.env.example` with the 30 undocumented names (names and comments only, no values) and remove the duplicate `CRON_SECRET`.
- [ ] **D2.18 [P]** Add a Content-Security-Policy header in `next.config.mjs` (report-only first). Sitemap: drop redirects and aliases, add the ~15 missing indexable pages, use real `lastModified`.
- [ ] **D2.19 [P]** Docs: update `AGENTS.md` (Cloudflare deployed, 58 agents), pricing in game plan, PRD, roadmap, `docs/public-mcp.md` (27 tools), README and `architecture.md` (Vault → Contracts and Files).
- [ ] **D2.20 [P]** Accessibility: focus trap, Escape and `role="dialog"` on the mobile drawer; show Ask Artie on phones.

### Optimize

- [ ] **D2.21 [O]** Performance advisor: wrap `auth.uid()` in `(select auth.uid())` across 144 policies via a new migration; add the 27 missing foreign-key indexes. Do not apply.
- [ ] **D2.22 [O]** Dedicated signing secret for source-review snapshots instead of the service-role key (`lib/env.ts`, `catalog/import-dsp`, `onboarding/website`).
- [ ] **D2.23 [O]** Pin SSRF fetches to the validated IP (`lib/byok.ts:216-227`, `lib/mcp-client/servers.ts:62-68`).

## D3 Deploy (Patrick)

- [ ] **D3.1** Review and merge PRs one at a time; each stays small.
- [ ] **D3.2** Apply migrations in the runbook order from D1.4 (049 and 044 first; 052 if P1 says unapplied; 054 before 019/020). Verify with `list_migrations` and the verification queries.
- [ ] **D3.3** Cloudflare: per P5.

## D4 Debug

- [ ] **D4.1** Re-run the deterministic QA scan (secrets, auth, RLS, env, webhooks) and confirm blockers are 0.
- [ ] **D4.2** Live smoke: public pages 200; protected routes 401; `/api/rostr/*` no longer open; `/venues` no longer errors; `get_runtime_errors` clean for 24 h.
- [ ] **D4.3** Re-run Supabase advisors; SECURITY DEFINER view count falls.
- [ ] **D4.4** Run Jev/PAL adjudication when the bridge is available, and record the verdict.
