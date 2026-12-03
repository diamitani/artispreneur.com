# I. Project Master Doc: Artispreneur as-is (2026-12-02)

Every number below was observed in the repo or on a live platform during this audit; detail and file citations are in `parts/`. Where something is unknown it says UNVERIFIED or `[Patrick to set]`. Nothing is estimated.

## 1. Overview

Artispreneur (www.artispreneur.com) is an AI business platform for independent music artists. An artist chats with "Artie" (an AI manager) and uses a marketplace of skills to build an EPK, manage contracts, register royalties, organize a catalog, find directory contacts and run an Academy track. Work is saved as drafts that the artist approves; the system is designed never to invent facts about the artist.

Business use case: subscription and pay-per-use revenue from artists (All-Access, Pro, credits, EPK Builder), plus planned Label seats and a Connect marketplace for artist services.

Origin to now (full table in `parts/01-origin-to-now.md`): concept and directory (Sep 2026, first docs Sep 14) → catalog and game plan (Oct 1) → skills, Vault, ChatGPT app → Rostr agent harness → "Artispreneur OS" package (Oct 17, mostly unbuilt) → pricing reset (Oct 28) → QA hardening (Nov) → Cloudflare agents Worker deployed (Nov 30) → EPK pricing, one-chat first screen, design passes, Contracts and Files split (Dec 1 to 2). The git history holds only 56 commits (Nov 30 to Dec 2), so it was squashed or imported; `CHANGELOG.md` is the real history.

## 2. Project goals (KPIs and reporting)

North-star outcome: an independent artist gets real, verified, approved work done (EPK sent, contract reviewed, release registered) in their first session, and pays for it. KPI tree and cadence are in `C-kpi-tracking.md`. Observed baselines (Supabase table estimates, 2026-12-02): 28 profiles, 1 purchase, 5 EPK packages, 5 contracts, 270 service runs. Targets are `[Patrick to set]`; none were invented.

## 3. KPI reporting framework

See `C-kpi-tracking.md` for sources, display and cadence. P&L ownership: **Patrick Diamitani** is the single owner of success or failure for revenue, cost and product truth. Build agents are accountable to the Execution Handoff (`K`) guardrails.

## 4. Features (NPAO tag, 4Ds phase)

| Feature | State (verified) | NPAO | Phase |
|---|---|---|---|
| Ask Artie chat (free pool, gateway, BYOK, tools, credits) | Live | N | D4 maintain |
| Skills marketplace: 48 listed (47 free, 1 paid EPK $19.99); 57 registry skills, only 3 execute through the harness | Live, partly labeled-only | A | D2 |
| EPK Builder ($19.99 one-shot, $5.99 updates; gold editorial default; PDF) | Live | N | D4 |
| Contracts (AI drafting from prompt or document, verified analysis) and Files | Live Dec 2 | N | D4 |
| Catalog upload, metadata, splits | Live | N | D4 |
| Royalties (check, registry lookups) | Live | A | D4 |
| Directory (53,612 listings per migration 052 comment; contact count UNVERIFIED) and CRM | Live; gating gap (finding 6) | A | D2 |
| Academy, Daily, Blog, Press | Live | P | D4 |
| Stagecraft (venues, bookings) | Broken in prod: `public.venues` missing | A | D3 apply 049 |
| Stripe Connect and Economy marketplace | Demo-grade: mock checkout, fake success pages | A | D2 fix or hide |
| Label OS | Planned only, checkout returns 503 | O | PreD decide |
| 58-agent Cloudflare Worker | Deployed, cutover flag off | O | PreD decide |
| MCP server (27 tools), ChatGPT app, Claude plugins | Live (plugins stale) | P | D2 |

## 5. End users

Primary: independent music artists (solo, non-technical). Secondary: managers (`/for-managers`), small labels (Label OS planned), admins (two hard-coded emails). Anonymous visitors use directory, academy, blog, press, `/epks`. Counts: 28 profiles today. Technical level: low; the product must never require the artist to configure anything.

## 6. Tech stack

Production: Next.js 14 App Router on Vercel (project `artispreneur-com`, Node 24, iad1); Supabase Postgres 17 (project `website`, us-east-2; 113 tables, RLS on all; no edge functions); Stripe and RevenueCat billing; Vercel AI Gateway plus a free model pool and user BYOK keys (AES-256-GCM); Resend email; HubSpot; Langfuse, Sentry, PostHog; Cloudflare Worker `artispreneur-agents` (58 agents, Durable Object, Analytics Engine declared). Diagram: `D-architecture.mmd`.

Development and staging: Vercel preview deployments (SSO protected); local `npm run dev`; CI is lint, typecheck, build (workflow files not independently verified); tests via `npm test` (29 chained commands, 869 passing in this audit); `npm run agents:build`; `cd cloudflare && npm run verify`.

**Key Sheet (pointer map, never values).** Secrets live in Vercel project environment variables (names in `.env.example`; 30 names are used in code but undocumented, listed in `parts/05-backend-qa-report.md` check c), Supabase project settings, Cloudflare Worker secrets (`cloudflare/DEPLOY.md`), and a Vercel AI Gateway key labelled "artispreneur-agents Cloudflare Worker". Highest-value undocumented names: `SENSITIVE_DATA_KEY` (encrypts stored tax IDs), `RESEND_API_KEY`, `CLOUDFLARE_AGENT_SECRET`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`. Not inspected: Stripe, RevenueCat, Sentry, PostHog, Langfuse, Resend, HubSpot dashboards.

**Data resources.** `docs/00-game-plan-one-must-act.md`, `docs/28-artispreneur-os/`, `docs/v1-launch-checklist.md`, `docs/22-runbook.md`, `CHANGELOG.md`, `supabase/website-project-full-schema-2026-09-23.sql`, `lib/rostr/skill-registry.json`, `cloudflare/README.md`, `cloudflare/FORMAT.md`, `cloudflare/DEPLOY.md`.

## 7. Build plan

The plan going forward is a hardening plan, not a feature plan, ordered by NPAO. Summary here, tasks and checkboxes in `J-build-guide.md`:
- PreD: Patrick answers 5 decisions (Executive Summary).
- D1 Design: additive migration specs, fail-closed spec for fake endpoints, Stripe webhook retry design.
- D2 Develop: remove or gate fake surfaces, fix webhooks, close directory gate, wire `checkDraft` into chat saves, doc and cleanup.
- D3 Deploy: Patrick applies migrations and merges.
- D4 Debug: re-run QA, verify live, update docs.

## 8. Deployment plan

Method: git push to `main` deploys to Vercel production automatically (latest: `dpl_8WUYfpvNVJQ879eNqn4NW8KKXTri`, commit `9d6e51a`, READY). Rollback: Vercel instant rollback to a prior READY deployment. Access control: production merges and production migrations wait for Patrick (AGENTS.md). Cloudflare: `wrangler deploy` is manual and approved by Patrick. Note: six production deploys were BLOCKED between September and Nov 19, then none until Dec 2; the cause is not visible from the tools used, so check the Vercel dashboard.

## 9. Testing plan

Existing: 29 chained commands in `npm test` (869 of 869 passing across the 26 that print summaries), `tsc` 0 errors, lint 0 errors (5 warnings), `agents:build --check` fresh. Gaps: 20 test files are not in `npm test` or any CI workflow (including `tests/claude-plugins.test.ts`, which currently fails because generated plugin output is stale); Playwright e2e, SQL ledger tests, evals and Cloudflare verify were not run in this audit; no test enforces "no mock data". Definition of done for each fix in `J`: a test that fails before and passes after, `npm test` green, and re-run of the QA scan with the finding closed.

## 10. Tools and scripts

`npm run agents:build` (regenerate `lib/rostr/agents.generated.ts`), `npm run agents:build -- --check`, `npm test`, `npm run lint`, `npx tsc --noEmit`, `npm run qa:backend` (`scripts/run-backend-qa-agent.ts`, a Rostr self-test agent, not the Jev QA), `npm run evals`, `npm run stripe:sync`, `npm run epk:build`, `cd cloudflare && npm run verify|smoke`. The `jev-backend-qa` tooling (`backend_checks.py`, `jev-qa`) was not available in this session; the QA pass used equivalent hand-written scans (scripts were in the session scratchpad and are not committed).

## 11. Documentation needed

| Doc | Audience | Owner | Status |
|---|---|---|---|
| `AGENTS.md` (Cloudflare "not deployed", "57 agents", pricing) | every agent session | Patrick | Stale: update |
| `docs/00-game-plan`, `01-prd`, `05-roadmap`, `08-business-plan` | Patrick, investors | Patrick | Stale pricing ($9.99, $99, $29) and counts |
| `docs/public-mcp.md` | external developers | Patrick | Says 18 tools; 27 live |
| `README.md`, `architecture.md` | contributors | Patrick | Still describe the Vault |
| `.env.example` | operators | Patrick | 30 names missing |
| Migration apply-order runbook | Patrick | Patrick | Missing; 14 duplicate prefixes |
| This audit package | Patrick | Patrick | Current as of 2026-12-02 |

## 12. Next steps

First Necessity: **remove the places where the site shows something that is not real** (fake success pages, mock checkout, fabricated rostr endpoints), because they violate the first product rule and one of them sits on a payment path. Ordered list is `J-build-guide.md` Phase D2. Patrick's decisions come first (PreD).

## 13. Collaborators

Owner and P&L: Patrick Diamitani. Manager: Patrick. Builders: Claude Code, Codex and other agent sessions under `AGENTS.md`; PRs are opened by agents, merges are Patrick's. Team and ELT: none recorded; the docs note a technical co-founder is not recorded as hired (UNVERIFIED).

## 14. PRD (as-is, derived from the code and docs)

**Problem.** Independent artists run a business with no team: registrations, contracts, press kits, bookings, royalties. Generic AI invents facts and cannot be trusted with career documents.

**Solution.** An agentic platform that works only from facts the artist supplies, with deterministic verification (`lib/rostr/verification.ts`) and human approval before anything is final.

**In scope (live today).** Ask Artie chat; skills marketplace; EPK Builder; Contracts and Files; catalog and metadata; royalty checks; directory and CRM; Academy and content; MCP, ChatGPT and Claude plugin surfaces; Stripe and RevenueCat billing with a credit wallet; BYOK; admin.

**Out of scope or not yet real.** Label OS (planned); Connect/Economy marketplace (demo-grade); the Artispreneur OS registry and hash-chained ledger described in `docs/28` (0 of 80 build tasks done; no registry code found); Playwright EIN/LLC workers promised in the older PRD (not found); annual billing (none in code).

**Success criteria.** Every claim in artist-facing output re-derives from supplied facts; every paid skill checks entitlement before any model call; every visible success state is backed by a real event; production schema equals repo schema; QA scan has no blockers.

**Non-functional requirements.** Entitlements fail closed. No secrets in code. RLS on every table (met: 110 of 110). Manifests narrow (`maxSteps` at most 12; note `pal.ts` has a looser 100 check). Public pages return 200 in under 1 s (met: 0.26 to 0.72 s on 8 pages). CSP header (missing on `/`).

**Risks.** (1) Fake-success surfaces on payment paths. (2) Production schema drift (about 60 repo tables absent; about 50 live tables with no migration). (3) Permissive policies in unapplied migrations 019 and 020. (4) Contact directory readable by any signed-in user. (5) Webhook handler errors swallowed. (6) 15 skills sold at $0 that the registry marks subscription-only. (7) Chat saves bypass the invented-facts checker. (8) Stale docs misleading agent sessions (pricing, counts, "not deployed"). (9) Single-owner dependency for every migration and merge.
