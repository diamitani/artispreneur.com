# 05 - Backend QA report (deterministic, jev-backend-qa style)

Date: 2026-12-02 | Repo head 9d6e51a (branch claude/confident-wright-84qxs1) | Status: complete

**Verdict: BLOCK** (deterministic checks only). Jev/PAL adjudication was NOT run because the bridge/key is not available here, so every item below is a candidate, not an adjudicated finding. Nothing was modified, committed, deployed or migrated; scripts live in the session scratchpad.

Counts: 2 blocker candidates, 8 warnings, 10 minors.

## Blockers
- **B1** `supabase/migrations/019_stripe_connect.sql:36-39; supabase/migrations/020_artist_services_economy.sql:87-91`: **Permissive PUBLIC policies on connect_accounts and service_orders.** `create policy ... for all using (true) with check (true)` with no `to service_role`, so it applies to the PUBLIC role (anon + authenticated). With Supabase default grants this lets anyone holding the public anon key read and write connect_accounts (Stripe acct_ ids, contact_email, subscription state) and service_orders (buyer/seller ids, briefs, delivery files, amounts). Same pattern migration 004 removed from 001. Not corrected by any later migration (052 does not touch these tables). Candidate: verify against production grants/policies, then replace with `to service_role` (new additive migration; Patrick applies).
- **B2** `supabase/migrations/052_lock_down_anon_exposure.sql (header)`: **Migration 052 (anon write exposure on production) is documented as UNAPPLIED.** Header states the Supabase security advisor found anon INSERT/UPDATE/DELETE/TRUNCATE on directory_listings_public and six legacy views, RLS OFF on seed_import_progress and artistepks_stripe_events, and SECURITY DEFINER functions callable by anon. Dated 2026-11-30, 'Production applies this by hand (Patrick)'. Not verifiable from here (no DB access). Candidate blocker until Patrick confirms it was applied.

## Warnings
- **W1** `app/api/rostr/qa/route.ts:12-17; app/api/rostr/compress/route.ts:7-81`: **Unauthenticated internal harness endpoints with hardcoded sample data.** GET/POST /api/rostr/qa runs testingAgent.runFullAudit() and /api/rostr/compress runs a DAG executor, with no auth and no rate limit. compress returns hardcoded sample venues (Greek Theatre, Red Rocks, Bill Graham), a fixed 100.00 split and a fake 'ai-unlimited' plan as if real output, which conflicts with AGENTS.md rule 1 (no mock data). Both return err.message on 500. CONFIRMED LIVE on 2026-12-02: both returned HTTP 200 to an unauthenticated request on www.artispreneur.com. Candidate: require admin or remove from production.
- **W2** `app/api/connect/checkout/route.ts:53-58; app/connect/storefront/[accountId]/page.tsx:79-80`: **Mock checkout URL returned when Stripe is not configured.** When STRIPE_SECRET_KEY is unset the route returns 503 plus `mockCheckoutUrl` (cs_test_mock_<ts>) and the storefront page follows it. A fake success page for a payment that never happened; violates AGENTS.md rules 1 and 2. Also accountId is accepted unauthenticated and not checked against connect_accounts (Stripe will reject non-connected accounts, but an allowlist lookup would be tighter). app/economy/orders/confirmed/page.tsx:9 defaults session_id to 'cs_test_mock_123'.
- **W3** `app/api/paperclip/[...slug]/route.ts:52-58`: **Stub API proxy returns status 'mock_placeholder'.** Authenticated catch-all that echoes path and user id and reports status mock_placeholder. A stub presented as an API (AGENTS.md rule 2). Candidate: remove or label.
- **W4** `app/api/economy/services/route.ts:47-55`: **Public, unbounded select('*') on artist_services.** GET is unauthenticated, uses the service-role client, `select('*')` with no .limit/.range, filterable by seller. Public list endpoint that grows with the marketplace and returns every column. Candidate: explicit columns plus pagination.
- **W5** `lib/secure/crypto.ts:16; lib/email/service.ts; lib/env.ts; app/api/health/route.ts:40`: **Env vars read in code but absent from .env.example.** 30 names missing. Most security-relevant: SENSITIVE_DATA_KEY (encrypts stored tax IDs), RESEND_API_KEY, CLOUDFLARE_AGENT_SECRET, DIAGRID_API_KEY, BROWSER_CDP_TOKEN, CLOUDFLARE_BROWSER_API_TOKEN, VERCEL_TOKEN/VERCEL_SANDBOX_TOKEN, SUPABASE_URL, SUPABASE_ANON_KEY. Full list in 'Check c' section.
- **W6** `supabase/migrations/ (14 duplicated prefixes)`: **Duplicate migration numbers.** 14 numeric prefixes are shared by two files (009, 014, 019, 020, 021, 022, 023, 025, 026, 027, 030, 037, 044, 052). If applied through the Supabase CLI, version = numeric prefix, so duplicates collide in supabase_migrations.schema_migrations. Order within a prefix is alphabetical only. No gaps 001-053. Candidate: rename to unique, ordered versions or document the manual apply order.
- **W7** `supabase/migrations (66 tables)`: **RLS enabled with zero policies on 66 of 110 tables.** Deny-all for anon/authenticated by design (the app reaches them through the service-role client with route-level owner scoping). Safe only while every access path stays server-side; defense in depth is thin: a single route that forgets .eq('user_id') leaks across users. Lists in 'Check g'.
- **W8** `lib/env.ts; app/api/catalog/import-dsp/route.ts:13; app/api/onboarding/website/route.ts:25`: **SUPABASE_SERVICE_ROLE_KEY reused as the HMAC key for signed source-review snapshots.** signSourceSnapshot(secret=service-role key) signs preview tokens returned to the browser. Not a leak (HMAC output), but couples a root credential to a client-visible signature scheme; rotation of the service-role key invalidates previews and any HMAC oracle weakness touches the key. Candidate: dedicated signing secret.

## Minors
- **M1** `paperclip-master/ (7,766 tracked files)`: **Vendored third-party tree inflates every scan.** Source of ~440 secret-pattern false positives (test fixtures and redaction code). No real secrets. Candidate: exclude from CI scanners or move out of the app repo.
- **M2** `app/api/chat/11-route.ts, app/api/harness/runs/15-route.ts, app/api/settings/ai-key/7-route.ts, app/(app)/app/settings/10-page.tsx, components/settings/{8-ByokCard,9-AiPlansCard}.tsx, lib/ai/{2-user-key,3-provider,4-plans,5-entitlement,6-paid-budget}.ts, lib/rostr/{12-text-worker,13-hub,14-skills}.ts`: **14 stale numbered duplicate source files.** Tracked, never imported, drifted from the live files (e.g. 11-route.ts differs from route.ts by ~1,000 lines). They still go through tsc and lint, and could be mistaken for the real implementation. Candidate: delete.
- **M3** `app/api/catalog/upload/route.ts:96; upload/sign:87; upload/complete:77; catalog/[id]/assets:97; chat/attachments/route.ts:117`: **Route handlers rethrow unknown errors.** Each catch rethrows non-AudioStorageUnavailableError errors, producing an uncaught 500 with the framework default body instead of a JSON error. Candidate: catch-all JSON 500 after the typed branch.
- **M4** `app/api/spine/route.ts:49; app/api/catalog/export/route.ts:43; app/api/mcp/route.ts:65,71; app/api/contracts/route.ts:65; app/api/auth/password/route.ts:86,100,114`: **Raw error.message returned to clients.** 25 `NextResponse.json({ error: error.message })` sites; for Supabase/Postgres errors (spine:49, catalog/export:43, mcp:65) this can expose table/column/constraint names. Candidate: map to a generic message and log the original.
- **M5** `app/api/catalog/route.ts:48; catalog/export/route.ts:38; artist-assets/route.ts:44; connect/accounts/route.ts:121; desks/route.ts:22-23; academy/*; settings/smtp/route.ts:27`: **Owner-scoped list queries without .limit/.range.** 11 route files; each is filtered by user_id so exposure is limited to the user's own rows, but there is no cap (catalog list, desk_items, desk_conversations). Candidate: add limits/pagination.
- **M6** `app/api/cron/resend-nudges/route.ts:21-24; app/api/cron/comp-report/route.ts:20-24`: **Cron secret compared with !== (not constant time).** Bearer/x-cron-secret compared with plain inequality; the revenuecat route uses timingSafeEqual. Candidate: reuse the same helper.
- **M7** `app/api/track/route.ts:1-130`: **Public tracking beacon: no rate limit, read-modify-write with the service-role key.** Unauthenticated POST does a PATCH of visitors.meta using the raw REST service-role key; no rate limiting and non-atomic counters. /api/events does rate limit. Candidate: add takeToken and an atomic RPC.
- **M8** `lib/byok.ts:216-227; lib/mcp-client/servers.ts:62-68`: **SSRF check is validate-then-fetch (DNS rebinding window).** User-supplied BYOK base URLs and MCP server URLs are validated (https only, private/reserved ranges refused after DNS lookup) but fetch() re-resolves at request time; the code comments acknowledge the limitation. Redirects are refused. Outbound catalog webhooks and website intake go through safeRemoteFetch. Candidate: IP-pinned fetch.
- **M9** `/.env.example:31 and :190`: **CRON_SECRET defined twice in .env.example.** Duplicate key; harmless but confusing.
- **M10** `next.config.mjs; vercel.json; live response headers`: **No Content-Security-Policy header.** Live `/` returns HSTS, nosniff, X-Frame-Options, Referrer-Policy and Permissions-Policy but no CSP; no CSP is configured in next.config.mjs or vercel.json. Static HTML also carries `access-control-allow-origin: *` (Vercel CDN default for cached pages). Candidate: add a CSP report-only first.

## Per-check results (a-j)

| Check | Result | Count | Method |
|---|---|---|---|
| a secrets | PASS | 0 real of 447 raw hits | Regex over all 12,893 tracked files for Stripe sk_/rk_/whsec_, JWT, AIza, gh*_/github_pat_, PEM, AKIA, xox*, sb_secret_, sk-/sk-ant-, Langfuse, xAI, Groq and generic key=value. Hits are test fixtures and redaction code (paperclip-master/, tests/paid-project-and-byok.test.ts:22,35, tests/studio-session.test.ts:6, apps/data-api/test/studio.test.ts:16). Only *.env.example files tracked. Values never printed. |
| b throws / unhandled chains | WARN (minor) | 5 rethrows in 5 routes; 0 unhandled chains in routes; 25 raw error.message returns | Scan of 201 route files for bare `throw`, `.then(` without `.catch`, and error.message in responses. Non-route `.then` without catch: lib/auth/confirm.ts:92-95 (wrapped by outer catch), lib/directory.ts:373,414, lib/agent/stream-budget.ts:48 (not route handlers, reviewed only by pattern). |
| c env vs .env.example | WARN | 30 of 104 names used in code are missing from .env.example | process.env.X and process.env["X"] over app/, lib/, components/, middleware, instrumentation, sentry, next.config (tests excluded). See list below. 34 names are in the example but not read in app code (some are read in scripts/, cloudflare/ or via lib/env.ts schemas). |
| d unbounded selects | WARN | 11 route files; 1 public (economy/services) | Multi-line scan of `.from().select()` chains with no .limit/.range/.single/head within 8 lines, excluding writes. Each hit reviewed by hand: 10 are owner-scoped, 1 is public. Helper libraries under lib/ were not exhaustively scanned. |
| e routes without auth | see table below | 201 route files; 59 without a direct auth marker; 14 truly unauthenticated | Auth markers: getRequestUser, requireAdmin, requireVaultUser, requireStagecraftUser, requireConnectOwner, gptContext, readSignedJobRequest, userFromBearer, deskContext, guard, CRON_SECRET, Bearer. Helper functions (deskContext, guard) opened and confirmed to call getRequestUser and return 401. |
| f service-role in client | PASS | 0 of 182 client components | Every 'use client' file checked for SERVICE_ROLE, createServiceClient, supabase/server, next/headers, node:crypto/fs. lib/supabase/server.ts and lib/gpt/auth.ts are `server-only`. No NEXT_PUBLIC_ var carries SECRET/SERVICE/PRIVATE/TOKEN/PASSWORD. Note W8 (service-role key reused as HMAC key). |
| g RLS / policies | BLOCK candidate | 110 tables created; 0 without ENABLE RLS; 66 with RLS and no policy; 2 with PUBLIC `using(true)` write policies | Static parse of supabase/migrations (comments stripped). Policies created in DO blocks or via format() would not be seen; production state not queried. |
| h migrations | WARN | 67 files, 14 duplicate prefixes, 0 gaps; 2 CREATE TABLE without IF NOT EXISTS (026_legacy_atomic_budget.sql, 027_xai_starter.sql); 2 CREATE FUNCTION without OR REPLACE (026); CREATE POLICY without matching DROP IF EXISTS in 001 (6) and 009 (3); 046 and 052 contain DELETE statements | Static parse. Also 14 stale numbered source copies (M2). |
| i webhooks | PASS | 6 inbound webhooks, all verify | billing/webhook (Stripe constructEvent on raw body), billing/webhook/revenuecat (timingSafeEqual on Authorization), contracts/webhook (HMAC-SHA256, fails closed), connect/webhooks/subscriptions and /thin (stripe-signature + secret), agent-jobs/callback and /tools (signed request, CF_AGENTS_SECRET). catalog/webhook is an authenticated outbound test sender, not an inbound hook. |
| j dangerous patterns | WARN (minor) | dangerouslySetInnerHTML 1 (safe), eval 0, CORS 0, open redirects 0 | components/seo/JsonLd.tsx:9 escapes `<`. Redirects use new URL(next, origin) behind safeNext or fixed paths; oauth/decision redirects to the Supabase-supplied redirect_url. User-URL fetches go through safeRemoteFetch or validateByokBaseUrl (M8). No CORS headers anywhere (same-origin only). Mock checkout URL (W2). |

### Check e: routes without auth, classified

Public by design (acceptable): `/.well-known/*`, `/blog/feed.xml`, `/sitemap-*.xml`, `/api/academy/curriculum/[slug]`, `/api/academy/verify/[code]` (certificate lookup), `/api/directory`, `/api/directory/facets`, `/api/gpt/openapi`, `/api/router/v1/models`, `/api/skills/[slug]/package` (redirect), `/api/og`, `/api/health`, `/api/waitlist`, `/api/newsletter/subscribe|unsubscribe`, `/api/intent` (rate limited, read-only tools), `/api/epk/build` (rate limited, 64 KB body cap), `/api/agent/preview` (IP rate limited), `/api/events` (rate limited), `/api/track` (see M7), `/go/[partner]`, `/ref/[code]`, `/auth/callback`, `/auth/confirm`, `/api/auth/google|password|signout`, `/api/connect/checkout` (buyer checkout, see W2).

Verified signature/secret protected: 6 webhooks (check i), `/api/cron/*` (CRON_SECRET), `/api/rollup` (CRON_SECRET), `/api/agent-jobs/callback|tools` (signed).

Authenticated via helper (the file itself has no getUser call): `/api/desks/*`, `/api/chat/history`, `/api/artist-memory`, `/api/catalog/import-csv|import-dsp`, `/api/onboarding/*` (deskContext), `/api/royalties/*`, `/api/secure/*` (guard), `/api/vault/*` (requireVaultUser), `/api/stagecraft/*`, `/api/connect/accounts/*`, `/api/gpt/*` (gptContext), `/mcp/account` (bearer), `/api/rostr/chat` (delegates to /api/chat). `/api/admin/*` all call requireAdmin.

Not clearly public by design (candidates): `/api/rostr/qa` and `/api/rostr/compress` (W1), `/api/economy/services` GET (W4), `/api/paperclip/*` is authenticated but a stub (W3). `/mcp/royalties` was checked by hand and requires a Supabase bearer JWT (401 with WWW-Authenticate otherwise).

### Check c: env names read in code but missing from .env.example

ARTISPRENEUR_AI_PLANS_ENABLED, ARTISPRENEUR_OPENAI_MODEL, ARTISPRENEUR_SELECTABLE_MODELS, BROWSER_CDP_TOKEN, BROWSER_CDP_URL, CHROMIUM_PATH, CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_AGENT_SECRET, CLOUDFLARE_AGENT_URL, CLOUDFLARE_BROWSER_API_TOKEN, DEV_PREVIEW_NOSTRICT, DIAGRID_AGENT_RUNNER_URL, DIAGRID_API_KEY, DIAGRID_APP_ID, GOOGLE_OAUTH_ENABLED, MUSICBRAINZ_USER_AGENT, NEXT_PUBLIC_ARTIE_TIP_DWELL_MS, NEXT_PUBLIC_FREE_POOL_NOTICE, NEXT_PUBLIC_INTAKE_SHORT, OPENAI_APPS_CHALLENGE_TOKEN, RESEND_API_KEY, ROYALTIES_ALLOW_UNVERIFIED_TEMPLATES, ROYALTIES_RUNNER_ENABLED, SENSITIVE_DATA_KEY, SUPABASE_ANON_KEY, SUPABASE_URL, USER_MCP_TOOLS_ENABLED, VERCEL_OIDC_TOKEN, VERCEL_SANDBOX_TOKEN, VERCEL_TOKEN.

### Check g: tables with RLS enabled and no policy (deny-all)

profiles, token_budgets, stripe_events, rag_chunks, waitlist_leads, epk_packages, project_workspaces, artist_assets, agent_feedback, rate_limit_buckets, artist_contacts, artist_listings, artist_claims, agent_actions, artist_contracts, artist_contract_events, official_journeys, official_milestones, official_clicks, user_ai_keys, user_ai_subscriptions, artist_submissions, legacy_token_reservations, newsletter_subscribers, agent_starter_limits, credit_wallets, credit_ledger, credit_reservations, credit_free_pool, download_purchases, agent_proposals, royalty_checks, chat_message_usage, user_api_keys, chat_usage_daily, agent_events, email_sends, artist_release_dates, points_ledger, referral_codes, referrals, referral_earnings, contract_sends, label_workspaces, roster_members, spine_* (14 tables), tool_installations, royalty_ledger, data_issues, chat_attachments, agent_files, computer_credit_tasks, sensitive_tokens, sensitive_access_log, payment_method_refs, user_mcp_servers, venues, venue_blocked_dates, venue_bookings, stagecraft_waitlist, agent_projects, user_smtp_accounts, smtp_send_log, storage_addons, artist_folders. Intentional for sensitive tables (profiles, sensitive_tokens, user_ai_keys, credit_*); per-table intent is not recorded in the migrations for the rest.


## Build health

| Step | Result | Detail |
|---|---|---|
| `npm ci --no-audit --no-fund` | PASS | 857 packages in 23 s through the proxy; package-lock.json unchanged (git status clean for tracked files). |
| `npx tsc --noEmit` | PASS | 0 errors, 28 s. |
| `npm run lint` | PASS (5 warnings, 0 errors) | 3x @next/next/no-img-element (TrackCardGrid.tsx:68, TrackSpreadsheetTable.tsx:144, IntakeWizard.tsx:646), 2x react-hooks/exhaustive-deps (ThreadsClient.tsx:106 and one at :154 of a layout/auth component). |
| `npm run agents:build -- --check` | PASS | lib/rostr/agents.generated.ts and lib/desks/souls.generated.ts are up to date. |
| `npm test` (run as the 29 chained commands from package.json, each separately, 300 s cap) | PASS | All 29 commands exited 0. The 26 TAP-reporting commands total 869 tests, 869 pass, 0 fail, 0 skipped. The 3 script-style commands (tests/catana-dsp-e2e.ts, scripts/qa/catana-qa.ts, tests/harness/hub.test.mjs) exited 0 and print no TAP summary; the `agents:build --check` command is the same check as above. Not run: `npm run test:e2e` (Playwright), `test:ledger-sql` and `test:credits-sql` (need a database), `evals`, `cloudflare/` verify and smoke. |

Environment note: no .env.local was present, so tests ran against the repo's own mocks; green here does not prove behavior with real Supabase, Stripe or AI Gateway credentials.

## Live smoke (production, https://www.artispreneur.com, 2026-12-02; single requests, no load)

| Request | Status | Latency | Note |
|---|---|---|---|
| GET / | 200 | 0.53 s | 221 KB |
| GET /pricing | 200 | 0.72 s | 162 KB |
| GET /api/health | 200 | 0.56 s | `ok:true`; reports stripeMode live, supabase, resend, cron, harness, cfAgentsWorker true; geminiFree, videoRender, mlcLookup false. Unauthenticated body names the Supabase project ref (low-sensitivity, but public). |
| GET /sitemap.xml | 200 | 0.36 s | 32 KB |
| GET /robots.txt | 200 | 0.26 s | |
| GET /directory | 200 | 0.48 s | 263 KB |
| GET /epks | 200 | 0.37 s | |
| GET /login | 200 | 0.41 s | |
| POST /api/billing/portal | 401 | 0.18 s | expected |
| GET /api/catalog | 401 | 0.24 s | expected |
| GET /api/chat/history | 401 | 0.34 s | expected |
| GET /api/vault/contracts | 401 | 0.19 s | expected |
| GET /api/royalties/runs | 401 | 0.19 s | expected |
| GET /api/credits | 401 | 0.18 s | expected |
| GET /api/files | 401 | 0.20 s | expected |
| GET /api/connect/accounts | 401 | 0.18 s | expected |
| GET /api/admin/users | 403 | 0.18 s | expected (forbidden, not 401) |
| GET /api/economy/services | 200 | 0.41 s | public, returned `{"services":[],"totalCount":0}` (empty state, no fake rows) |
| GET /api/rostr/qa | **200** | 0.35 s | **unauthenticated; ran the internal audit on production (confirms W1)** |
| POST /api/rostr/compress | **200** | 0.18 s | **unauthenticated; returned the hardcoded sample DAG result (confirms W1)** |

Headers on `/`: HSTS (2 years, preload), X-Content-Type-Options nosniff, X-Frame-Options SAMEORIGIN, Referrer-Policy, Permissions-Policy present. No Content-Security-Policy (see M10). `access-control-allow-origin: *` is present on the statically cached HTML (Vercel CDN default); the 401 API response carried no CORS header. I did not probe the database with the anon key: B1 and B2 are code-and-migration findings only.

## What remains the user's call

- Confirm or apply migration 052 on production (B2) and decide on a new additive migration scoping the two `using (true)` policies to `service_role` (B1). Migrations are applied by Patrick, never by an agent.
- Decide whether /api/rostr/qa and /api/rostr/compress stay public; they are live and unauthenticated today (W1). Remove the mock checkout URL (W2) and the paperclip stub (W3).
- Add SENSITIVE_DATA_KEY, RESEND_API_KEY and the other 28 names to .env.example (names only); confirm they are set in Vercel. Rotation or new keys are yours.
- Decide on a dedicated HMAC secret for source-review snapshots (W8) and a CSP (M10).
- Renumber or document the 14 duplicate migration prefixes (W6) and delete the 14 stale numbered source copies (M2).
- Jev/PAL adjudication: run it when the bridge/key is available; this report is deterministic only. Production deploys and merges wait for your word.

