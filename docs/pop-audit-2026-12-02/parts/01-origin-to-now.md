# Part 01: Origin to now (audit slice, 2026-12-02)

Read-only audit. Anything not checked is marked UNVERIFIED.

## 0. Provenance caveat

- `git log` has 56 commits, all dated 2026-11-30 (3), 2026-12-01 (33), 2026-12-02 (20). The oldest commit (`4072319`) is a "fix:" commit, not an init commit, and PR numbers run to #294. So the history here was squashed or imported; the repo cannot show how the product began.
- Real history lives in: `CHANGELOG.md` (652 lines, earliest entry about 2026-11-21, entries not strictly ordered), dated docs (earliest decision 2026-09-14), `docs/redesign/BUILD_LOG.md` (Oct 3 era) and `docs/sessions/HISTORY.md` (5,380 auto entries, 2026-10-01 to 2026-11-17; each entry only counts goals/incidents/files, no content, so it is not usable as history).
- Everything before 2026-11-30 below comes from docs and migrations, not from git.

## 1. Timeline

| Date / era | What shipped or was decided | Evidence |
|---|---|---|
| Concept, Sep 2026 | Four surfaces (Academy, Directory, Services, Workspace); free Business Registration wedge (EIN/LLC/bank/PRO); catalog first, chat agent second, voice platform later. Roadmap phases 0-6. Design locked warm editorial light (Sep 14). Directory as data platform with 3 access tiers (Sep 14). | `docs/01-prd.md`, `docs/02-information-architecture.md`, `docs/03-system-architecture.md`, `docs/05-roadmap.md`, `docs/06-design-direction.md` |
| Foundation, Sep | Migrations 001-008: init, profiles, academy, RLS hardening, cost columns, token budgets, billing, subscription tiers. | `supabase/migrations/001`-`008` |
| Audit + intake, Sep 25-26 | Roadmap interview as only public intake; safe `next` redirect; artist asset library (private bucket); chat injects owned profile; feedback table. | `docs/product-audit-2026-09-26.md`, migrations 013, 015, 016, `docs/v1-launch-checklist.md` |
| Catalog / Desks, Sep-Oct | Catana catalogue, desks (AI manager workspaces) with library, canvas. | migrations 009, 009b, 010; `docs/07-catana-catalogue-architecture.md`, `docs/06-desks-plan.md` |
| Master plan, Oct 1 | One Must Act game plan: $10B exit Oct 1 2033, $200M ARR, 3 customers = "0"; scorecard row 1; 2 security fixes (catalog fetch SSRF, webhook default secret). | `docs/00-game-plan-one-must-act.md`, `docs/00-one-must-act-doctrine.md`, `docs/08-business-plan.md` |
| Skills + library, Oct 3 | Skills unified to 48, "Lab coming soon" removed, 257-prompt library, All-Access to $9.99/mo, 5-door nav, Custom GPT connection, download pack. | `docs/redesign/BUILD_LOG.md` (rows 6-14, Oct 3 section) |
| Vault/Shop/Contracts, Oct 6-7 | CEO and design review of Vault + Shop + Vault Contracts; migration 024; IA v3 "Vault + Shop". ChatGPT app candidate (release-readiness MCP tool). | `docs/24-ceo-review-vault-shop-contracts.md`, `docs/25-...`, `docs/26-...`, `architecture.md`, `docs/chatgpt-app-release.md` |
| Harness (Rostr), Oct | Rostr runtime, atomic claim, ledger/usage metering, agent_actions, stripe connect, economy/listings, contacts. | migrations 017, 018, 019_stripe_connect, 020-023 |
| Artispreneur OS plan, Oct 17-21 | POP package (workspaces, registry, ledger, 5 surfaces, OpenAI thesis); platform review: credit wallet, BYOK, public+account MCP, paid downloads, marketplace; Label OS review; Erin skills gap (to 57 skills). | `docs/28-artispreneur-os/*`, `docs/29-label-os-review.md`, `docs/30-erin-marketplace-skills-gap.md`, migrations 025_user_ai_keys, 028, 029, 036 |
| Pricing reset, Oct 28 | Ladder: Free / All-Access $20 mo / Pro $200 mo / Label $25 per seat (planned, not purchasable). No annual tier. | `lib/products.ts` (header block), `lib/tiers.ts`, migration 041_pro_tier |
| Model/connection policy, Nov 18 | Gemini policy note; free chat pool. | `docs/gemini4-byok-status.md`, `lib/ai/free-pool.ts` |
| QA hardening, Nov 20-30 | 280s stream watchdog, partial-reply saves, tool-syntax leak guard, save receipts, license-music no invented fees, comp account ($20) + daily spend report, SMTP send-from-own-address (migration 051), projects saved account-side (050), Stagecraft (049), leftover branches triaged (55). | `CHANGELOG.md` entries Nov 21 - Nov 30 |
| Live site fix plan, Nov 25 | WS0-WS10 (CI red, blank EPK page from X-Frame-Options, missing DB objects, OG tags, free-chat fallback, PDF export, perf, a11y). | `docs/qa/2026-11-25-live-site-fix-plan.md`, `docs/qa/ledger.md` |
| Files + storage, Nov 30 | Files library, OCR at upload, saved EPK PDFs, one account quota, storage add-ons (migration 052_storage_addons, not applied). | `CHANGELOG.md` "Files that stay"; `docs/storage-and-uploads.md` |
| Cloudflare agents, Nov 30 | Worker `artispreneur-agents` deployed with Patrick's approval; 58 agents in covenant format; app switch behind `CF_AGENTS_WORKER_ENABLED` (off by default, default agent `artist-bio`). | `cloudflare/DEPLOY.md`, `cloudflare/README.md`, `lib/agents/cf-agents-worker.ts` |
| EPK, Dec 1 | EPK Builder $19.99 one-shot + $5.99 update; gold editorial default; example EPKs on landing and `/epks`. | `CHANGELOG.md` Dec 1, `lib/products.ts` lines 261-262 |
| One chat, Dec 1 | + menu attaches skills (max 3) or any specialist; "Run it" opens the one chat; skill library page per skill; Vault flattened. | `CHANGELOG.md` Dec 1 (#270-#277) |
| Dec 2 design passes | Nine-door sidebar (#280), Start/Run/Grow homepage (#281), QA walkthrough fixes (#282), premium surfaces (#283), pricing cards (#284), montage hero (#285), calm chat (#286), section accents (#287), chat-first (#289, #292). | `CHANGELOG.md` Dec 2, git log |
| Dec 2 Contracts/Files | Contracts become own section; Vault becomes Files; folders (migration 053, not applied); AI drafting via PAL + `checkDraft`; verified AI analysis. | `CHANGELOG.md` top entry, `lib/ia.ts`, `supabase/migrations/053_artist_folders.sql` |

## 2. Original intent vs current product

| Promise | Status now | Evidence |
|---|---|---|
| Four surfaces: Academy, Directory, Services, Workspace (PRD, Sep) | All exist, plus much more. Signed-in IA is now ten doors (Home, Agent, Profile, Catalog, Contracts, Files, Directory, Artist Shop, Academy, Settings). | `lib/ia.ts` ("IA v5 - ten core sections") |
| `/free` Business Registration wedge with Playwright workers for IRS EIN and Secretary of State LLC filing | Page `app/(marketing)/free` exists. Playwright EIN/LLC workers: none found in `lib`/`app/api`/`scripts` (Playwright appears only in `lib/royalties/runner/drivers/playwright-cdp.ts`, `lib/catana/dsp-extractor.ts`, `lib/epk/pdf.ts`); the product now routes EIN/LLC through guided playbooks (`create-llc`, `get-ein`, `irs-ein-registration` skill). | `app/(marketing)/free`, `docs/05-roadmap.md` Phase 4 |
| Catalog backend (Catana) as memory, chat as hands | Built: catalog routes, upload dedupe, DSP import, split sheets, ISRC checks. Dedupe verified closed in QA ledger row 21. | `docs/qa/ledger.md`, `lib/catana/` |
| Rostr runtime at `/api/v1/run`; `/api/services/run` | Replaced: harness at `/api/harness/runs` (reserve then execute); `/api/services/run` is 410. | `docs/03-system-architecture.md`, `app/api/harness/runs/` |
| Desks (AI manager workspaces) | Renamed: desks, teams, then agents (migrations 022, 045); `/app/desks` kept as legacy route; "Run it" now opens one chat. | migrations `022_rename_desks_to_teams.sql`, `045_rename_teams_to_agents.sql`; `CHANGELOG.md` Dec 1 |
| "Vault" (record + catalog + contracts + files + outputs) | Split: Contracts is its own door; Vault is just Files (`/app/files`); `/app/vault/*` forwards. README and `architecture.md` still describe the Vault. | `lib/ia.ts`, `CHANGELOG.md` Dec 2 |
| "Skills" and "Services" | Public/workspace wording is "playbooks"; code and registry say skills (57). | `CHANGELOG.md` #282; `lib/rostr/skill-registry.json` |
| EPK Builder $29 one-time | Now $19.99 one-time + $5.99 update; subscribers unlimited. | `lib/products.ts` |
| Label plan $99/seat is "the revenue engine" | Label is planned/waitlist only, $25/seat, not purchasable. `/label` and `/app/label-os` pages exist. | `lib/products.ts` LABEL block, `lib/tiers.ts` |
| Voice/audio platform (Phase 6) | Not started (non-goal v1). | `docs/05-roadmap.md` |
| Human services marketplace Q4 2027 | Early: `/marketplace`, `/connect`, `/economy`, Stagecraft exist; seller recruitment pending (founding sellers). | `docs/28-artispreneur-os/09-platform-review-and-decisions.md`, migrations 019-022, 049 |
| Artispreneur OS: registry compiler, `runSkill()`, hash-chained ledger, `/platform`, `/app/registry`, `@artispreneur/skills` | Not built under those names. No `lib/registry/`, no root `registry/`, no `runSkill` in `lib`/`app`, no `ARTISPRENEUR_OS_ENABLED` anywhere, no `registry:docs` script, no `/platform` or `/app/registry` page, no hash-chain columns in `023_rostr_ledger.sql`. Build guide has 80 unchecked tasks, 0 checked. Partial analogues: `rostr_workspaces` (048), `rostr_usage_ledger` (023), Cloudflare registry (`cloudflare/src/registry.generated.ts`, `cloudflare/AGENT_INDEX.md`). | `docs/28-artispreneur-os/06-build-guide.md`; greps of `lib`, `app`, `package.json` |

## 3. Doc drift list

| Doc (claim) | Contradicting file / fact |
|---|---|
| `AGENTS.md` line 40: "all 57 agents" in `cloudflare/` | `cloudflare/README.md`, `cloudflare/AGENT_INDEX.md`, `cloudflare/DEPLOY.md` all say 58; `ls cloudflare/agents` = 58 dirs. 57 is the skill count (`lib/rostr/skill-registry.json`). |
| `docs/00-game-plan-one-must-act.md` s2: "42 pages and 63 API routes", "20 migrations (001-018)" | Now 139 `page.tsx` and 201 `route.ts(x)` under `app/`; 67 migration files, numbers up to 053. (The plan's own "20 migrations" vs "001-018" disagrees internally.) |
| Game plan s2/s4.2: All-Access $9.99/mo, Label $99/mo per seat; s4.2 item 4 says $99/yr; s6.1 revenue model uses $99/yr and $1,188/seat/yr | `lib/products.ts`, `lib/tiers.ts`: All-Access $20/mo, Pro $200/mo, Label $25/seat planned; no annual tier. `docs/redesign/BUILD_LOG.md` row 8 shows the $99/yr vs $9.99/mo conflict was open Oct 3. ARR model in the plan is therefore stale. |
| `docs/01-prd.md`, `docs/05-roadmap.md`: EPK Builder $29 | `lib/products.ts`: $19.99 + $5.99 update. Roadmap also: directory unlock "All-Access ($9.99/mo)". |
| `docs/28-artispreneur-os/09-platform-review-and-decisions.md` diagram: All-Access $9.99/mo + 1,000 credits | Superseded Oct 28 by $20/mo (`lib/products.ts`). |
| `docs/28-artispreneur-os/*` counts: "12 agents, 51 skills, 41,810 contacts" | 57 skills in registry; cloudflare 58 agents; `agents/` has 3 Rostr agent folders with manifests (`artist-bio`, `social-content`, `video-treatment`). `SYSTEM_GUIDE.md` also says 41,810 listings and 138,660+ in two places; PRD says ~83k and 138k+. UNVERIFIED which is true (needs a DB count). |
| 28-OS docs: migrations "028/029" for workspaces+ledger; registry output `lib/registry/registry.generated.ts` | 028 is `credit_wallet`, 029 `download_purchases`; workspaces are 048; generated file is `lib/rostr/agents.generated.ts` (AGENTS.md agrees). |
| 28-OS docs: PreD.3 fix duplicate migration numbers | Still duplicated: 019, 020, 021, 022, 023, 025, 026, 027, 030, 037, 044, 052 (two files each). `048_rostr_workspaces_and_skills.sql` header comment says "027_...". |
| 28-OS follow-ups: delete 13 numbered duplicate files | Still present and unimported: `app/api/chat/11-route.ts`, `app/(app)/app/settings/10-page.tsx`, `lib/ai/2-user-key.ts` to `6-paid-budget.ts`, `lib/rostr/12-text-worker.ts`, `13-hub.ts`, `14-skills.ts`, `app/api/harness/runs/15-route.ts`. |
| `lib/tiers.ts` NOTE (WS3): migration 008 constraint lacks 'pro', DB blocker | `supabase/migrations/041_pro_tier.sql` exists; comment stale. Whether 041 is applied in prod: UNVERIFIED. |
| `README.md`: "two areas: The Artist Vault and The Artist Shop"; docs index lists `docs/24-ceo-review...` | `lib/ia.ts` is v5 with ten doors; Vault is gone as a door. (`lib/vault/` does exist: api.ts, contracts.ts, schemas.ts.) |
| `architecture.md`: "Information Architecture v3, four sections" | `lib/ia.ts` v5. `docs/02-information-architecture.md` route map (seven marketing routes, one `/app`) is Sep-era; marketing now has ~50 route groups. |
| `CHANGELOG.md` Dec 2 #280: "nine core areas" | `lib/ia.ts` header: ten after Contracts + Files split (same day). |
| `SYSTEM_GUIDE.md`: chat falls back to "mock response" when no key; projects persist to localStorage | Projects now account-side (migration 050, changelog Nov 28). `app/api/chat/route.ts` contains no "mock" string, so the mock-response description appears stale (AGENTS.md rule 1 forbids it anyway). |
| `AGENTS_MASTER.md`: "12 LangChain vertical sub-agents + 6 desks + 48 skills"; absolute `/Users/patmini/...` links | Counts differ from code (57 skills, 58 Cloudflare agents); links dead outside Patrick's Mac. |
| Game plan s4.2 #6-7: repo cleanup, replace boilerplate README | README replaced; but root still holds `artispreneur-epk-agent`, `artispreneur-epk-agent 2`, `paperclip-master`, `probe.tmp.mjs`, `harness/`, `videos/` etc. (cleanup not done). |
| Game plan s3: 40% week-1 activation etc.; PostHog funnel event names | `docs/product-audit-2026-09-26.md` uses different event names (`roadmap_cta_clicked` ... `first_deliverable_saved`). Not reconciled. |
| `docs/03-system-architecture.md`: "Rostr runtime (mock mode in v1)" | Harness is live with entitlement + verification; mock mode no longer in the described flow. |
| `docs/qa/ledger.md` rows 2 and 3 | Marked "production rerun outstanding" since Nov 21; no later closure found. |

## 4. Standing rules (AGENTS.md) and enforcement

| Rule | Where enforced |
|---|---|
| 1. No mock data | No single guard. Evidence by changelog: sample contract pages removed (Dec 2); `tests/catalog-truth.test.ts`, `tests/remaining-qa.test.ts`. Residual: `components/marketing/HeroCommandConsole.tsx` has `SAMPLE_PROMPTS` (prompt suggestions, not data). Not mechanically enforced. |
| 2. Everything works | Honesty tests, e.g. lyric-video playbook rules and `tests/skills-load.test.ts`; `lib/rostr/skills.ts`, `skill-registry.json`; Cloudflare labels 10 skills `skill_not_ready` (501). |
| 3. No invented facts | `lib/rostr/verification.ts`: `unsourcedNumbers` (l.84), `unsourcedClaims` (l.166), `checkDraft` (l.206); used by `lib/contracts/agent.ts`, `cloudflare/src/core/run.ts`; tests `tests/harness/claims.test.ts`, `tests/bio-grounding.test.ts`. |
| 4. Drafts until approved | `lib/rostr/pal.ts` `HUMAN_REVIEW_CRITERION` (l.195); used in `lib/contracts/agent.ts`, `cloudflare/src/core/run.ts` (status `draft_pending_review`); `tests/harness/agents.test.ts`. |
| 5. Build before branding | Process rule only; not code-enforced. |
| Entitlements fail closed | `lib/entitlements.ts` (fail closed to "free"/denied), `lib/ai/entitlement.ts`, `app/api/harness/runs/route.ts` (402/503 paths), `lib/tiers.ts` `asTier`; `cloudflare/src/core/ticket.ts`; `tests/billing-entitlements.test.ts`, `tests/stripe-tiers.test.ts`. |
| No secrets | `.gitignore`/`.env.example`; CI secret scan: UNVERIFIED. |
| Generated agents file | `scripts/build-agents.ts --check` is inside `npm test` (package.json). |
| Manifests narrow | `lib/rostr/pal.ts` `validateAgentManifest` (read-only tools, maxSteps 1-12). Note a looser check exists nearby (maxSteps up to 100, l.176-180). |
| Migrations additive/ordered | Convention only; duplicates exist (see s3). Applied by Patrick: Dec 2 changelog says 053 and 052_storage_addons "not applied". |
| Tests part of change | `npm test` chain (one long `&&` string in `package.json`; a failure early hides later files, see WS0). `.github/workflows/ci.yml`. |

## 5. Open risks and pending decisions (from docs)

- Migrations pending production: 052_storage_addons and 053_artist_folders (changelog); 052_lock_down_anon_exposure status UNVERIFIED; game plan's 013-018 / launch checklist items 1-7 (024 contracts) status UNVERIFIED.
- Storage add-ons off until Patrick creates Stripe prices and sets `ARTISPRENEUR_STORAGE_ADDONS_ENABLED=true` (`.env.example`; changelog Nov 30). Prices are placeholders.
- Credits/BYOK/computer flags default off: `ARTISPRENEUR_CREDITS_ENABLED`, `ARTISPRENEUR_BYOK_ENABLED`, `ARTISPRENEUR_COMPUTER_USE_ENABLED=false` (`.env.example`); `docs/computer-paid-pricing.md` rates "PROPOSED, not approved"; credit chat OFF platform-wide, comp-only exception (changelog Nov 28).
- Cloudflare Worker deployed but cutover flag off; redeploys wait for Patrick; no UI calls approve/read yet; token usage not reported (`cloudflare/DEPLOY.md`).
- Label tier: planned, not purchasable; roster dashboard/seats unbuilt as a paid product (`lib/products.ts`).
- Game plan "1" gates A-E: all boxes unchecked in doc; scorecard has one row (2026-10-01, 3 customers). No later scorecard update found. 1-reached date blank.
- Open game-plan engineering items: global rate limit (code now documents Supabase global buckets, `lib/rate-limit.ts` header and migration 019_rate_limit_buckets; applied in prod: UNVERIFIED), admin by role (020_profiles_role exists, `tests/admin-role.test.ts`), PITR backups, Playwright e2e in CI (`.github/workflows/ci.yml` runs lint, typecheck, tests, build; no e2e step seen in the first 50 lines, rest UNVERIFIED).
- Owner decisions listed Sep 26 still open in doc: Stripe interval/tokens/access matrix (partly superseded by Oct 28 ladder).
- OS package: PreD tasks (merge QA branch, BYOK flag, migration renumbering, env docs, OpenAI demo, advisor paper) unchecked; ChatGPT app and Claude directory submissions pending (`docs/chatgpt-app-release.md`: "not published or approved"); Supabase OAuth server enablement.
- QA ledger rows 2 and 3 open.
- Technical co-founder (multiplier #2, "Now") not recorded as done.
- Two undeleted duplicate file sets and migration numbering risk a bad deploy (`docs/28-.../01-project-master-doc.md` risk table rates it Medium/High).
- Ryan Leslie call feedback ("cheap AI-built site") drove Dec 2 design passes; follow-up outcome UNVERIFIED.
