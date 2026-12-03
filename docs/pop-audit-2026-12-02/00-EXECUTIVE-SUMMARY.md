# Artispreneur: POP audit, as-is (2026-12-02)

Owner and P&L: Patrick Diamitani. Method: six read-only audits (swarm) over the repo at commit `9d6e51a` plus read-only Vercel, Supabase and Cloudflare calls. Nothing was deployed, migrated or changed on any platform.

## Read this first

The product is real and substantial: 139 pages, 200 API routes, 67 migrations, 58 deployed agents, 869 passing tests, clean typecheck and lint, and a live site that answers 200 on every public page checked. The risk is not "does it work." The risk is **a few places where the site shows or exposes something that is not real or not protected**, plus **production being behind the repo**.

### Decisions only you can make (nothing here was done for you)

1. **Was migration `052_lock_down_anon_exposure.sql` applied?** Its header says anonymous users can write to the public directory views until it is. The Supabase security advisor still lists 8 SECURITY DEFINER views. Unconfirmed from here.
2. **Migrations 019 and 020 must be fixed before they are applied.** They create `for all using (true)` policies with no `to service_role`, which would open `connect_accounts` and `service_orders` to anyone with the anon key. Those tables are not in production today, so nothing is exposed right now. A new additive migration is needed first.
3. **Which of the ~60 missing production tables to apply, and in what order.** Two are already causing live errors: `public.venues` (stagecraft `/venues` fails) and `public.agent_files`.
4. **Keep or remove the public fake endpoints** `/api/rostr/compress`, `/api/rostr/qa`, `/api/rostr/pop` (open, return 200 in production; `compress` returns hard-coded sample venues and a fake "ai-unlimited" plan).
5. **Cloudflare cutover.** The 58-agent Worker is deployed and healthy; the app flag `CF_AGENTS_WORKER_ENABLED` is off by default. `AGENTS.md` still says "not deployed." Your call when to turn it on.

### Top findings by severity (all candidates: Jev/PAL adjudication was NOT run, no bridge or key available)

| # | Severity | Finding | Where |
|---|---|---|---|
| 1 | Blocker | Open `using (true)` policies on `connect_accounts`, `service_orders` | migrations 019:36, 020:87 |
| 2 | Blocker | 052 anon-exposure fix documented as unapplied | migrations 052 header |
| 3 | High | Fake success pages: any `session_id` shows "Payment Successful" | `/economy/orders/confirmed`, `/connect/storefront/[accountId]/success` |
| 4 | High | Mock checkout and product data when Stripe key is missing (economy route returns 200) | `app/api/connect/checkout`, `connect/products`, `economy/services/[id]/book` |
| 5 | High | Public endpoints returning fabricated "verified" output | `/api/rostr/compress`, `/qa`, `/pop` |
| 6 | High | Any signed-in user can read the full contact directory (emails, phones), bypassing the paid gate | `004_rls_hardening.sql:106-137`, `lib/entitlements.ts` |
| 7 | Medium | Stripe billing webhook records the event first, then swallows handler errors and returns 200 (verified). A failed tier update is lost, and a Stripe retry would be skipped as a duplicate | `app/api/billing/webhook/route.ts:469-477` |
| 8 | Medium | RevenueCat webhook defaults the recorded price to 9.99 when none is sent (verified); the agent also reports it can reset a Stripe subscriber to free (not re-verified) | `app/api/billing/webhook/revenuecat/route.ts:83` |
| 9 | Medium | Chat saves bypass the invented-facts checker (`checkDraft`); save gate fails open when slug is undefined | `app/api/chat/route.ts`, `app/api/chat/tools.ts:466` |
| 10 | Medium | 15 skills are registry-internal "subscription only" but sold at $0 | `lib/rostr/skills.ts` registry |
| 11 | Medium | Production DB drift: ~60 repo tables absent, ~50 live tables with no repo migration | `06-live-infra.md` section 3 |
| 12 | Low | 14 dead numbered duplicate source files; 14 duplicate migration prefixes; 30 env vars undocumented | see QA report |

### What is clean

No real secrets in 12,893 tracked files (447 raw hits, all test fixtures or the vendored `paperclip-master/` tree). No service-role use in client code. All 6 inbound webhooks verify signatures. No eval, no open CORS, no unvalidated redirects. `tsc` 0 errors, `lint` 0 errors, `agents:build --check` fresh, 869 of 869 tests passing in the chained suite. 8 public pages 200 in 0.26 to 0.72 s; 8 protected routes returned 401, admin returned 403.

### What was NOT verified

Production migration status per file, CI results, Playwright e2e, SQL ledger tests, `cloudflare/` verify, Stripe/RevenueCat/Sentry/PostHog/Langfuse dashboards, which agents production routes to the Worker, the real contact count (docs say 41,810, about 83k, 138k+, 48k), and whether the two extra Cloudflare Workers (`artispreneur`, `artispreneur-agent-runtime`) are in use.

## Package map

| File | What it is |
|---|---|
| `A-intent-brief.md` | Intent brief |
| `I-project-master-doc.md` | Master doc: all 14 sections including PRD, KPI reporting framework, tech stack, P&L ownership |
| `B-jtbd.md` | Jobs to be done |
| `C-kpi-tracking.md` | KPIs and tracking (baselines are observed counts; targets left for you) |
| `D-architecture.mmd` | Architecture diagram source (Mermaid; PNG not rendered) |
| `J-build-guide.md` | Remediation and hardening build guide, PreD to D4, NPAO ordered |
| `K-execution-handoff.md` | Agent handoff prompt with guardrails |
| `parts/01-origin-to-now.md` | History, drift, rules enforcement map |
| `parts/02-sitemap-frontend.md` | Full sitemap (139 pages), nav model, journeys, frontend findings |
| `parts/03-backend-data.md` | 200-route API inventory, data model and ERD, billing, env, observability |
| `parts/04-agents-skills.md` | Agent census, skill anatomy, Ask Artie sequence diagram, guardrail map |
| `parts/05-backend-qa-report.md` + `findings.json` | Backend QA (jev-backend-qa style), BLOCK verdict, deterministic only |
| `parts/06-live-infra.md` | Live Vercel, Supabase, Cloudflare state and drift |
