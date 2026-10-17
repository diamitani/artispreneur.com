# J · Build Guide: Artispreneur OS

**Hierarchy:** Phase → Task `[NPAO]` → Subtask → Micro-step.
**Order inside each phase:** N → A → P → O.
**Rule:** every subtask has a **Done when**. Tests are built inside each phase, not saved for the end. Check boxes as you go; the build agent does the same.

Before every push, run the repo's own checks (CI runs the same):

```bash
npx tsc --noEmit && npm run lint && npm test && npm run build
```

---

## PreD: Pre-design (Oct 17 – Oct 24, 2026)

### PreD.1 Merge the backend QA fixes `[N]`
- [ ] Open a PR from `claude/pensive-franklin-65hnmy` to `main` (commit `bebbd04`: Connect storefront lockdown + fake marketplace sellers removed)
  - [ ] CI green (lint, typecheck, build, tests)
  - [ ] Deploy on Vercel
  - **Done when:** on production, `POST /api/economy/services` with no session returns **401**, and `GET /api/economy/services` returns no `srv_*_01` sample sellers.

### PreD.2 Turn the Grok EPK agent back on `[N]` 🔑 Patrick
- [ ] Follow `docs/byok-rollout.md` in order
  - [ ] Confirm migrations `025_user_ai_keys.sql` and `027_xai_starter.sql` are applied in Supabase (SQL editor: `select to_regclass('public.user_ai_keys');` returns a name, not null)
  - [ ] Confirm `BYOK_ENCRYPTION_KEY` is set in Vercel (Production)
  - [ ] For starter mode, set `GROQ_API_KEY` and `ARTISPRENEUR_STARTER_MODEL`
  - [ ] Set `ARTISPRENEUR_BYOK_ENABLED=true`, then redeploy
  - **Done when:** signed in on production, the Grok agent answers. Signed out, `POST /api/agent-grok` returns 401 (not 503).

### PreD.3 Fix duplicate migration numbers `[A]` 🔑 Patrick (DB access)
- [ ] In the Supabase SQL editor: `select version, name from supabase_migrations.schema_migrations order by version;` and save the output
- [ ] In one PR, rename the second file of each duplicated pair (019, 020, 021, 022, 023, 025, 026, 027) to a unique number. Use the order production actually applied them in.
- [ ] If production recorded them under other names, insert matching rows with `supabase migration repair` (see the Supabase docs). Never re-run a migration that already ran.
- **Done when:** `ls supabase/migrations | cut -d_ -f1 | sort | uniq -d` prints nothing, and `supabase db push --dry-run` against production lists **no** pending files.

### PreD.4 Fill `.env.example` gaps `[A]`
- [ ] Add names (never values) with one-line comments: `ARTISPRENEUR_AI_PLANS_ENABLED`, `ARTISPRENEUR_API_BASE_URL`, `ARTISPRENEUR_BYOK_ENABLED`, `ARTISPRENEUR_INTERNAL_API_KEY`, `BYOK_ENCRYPTION_KEY`, `RESEND_API_KEY`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `VERCEL_SANDBOX_TOKEN`, `VERCEL_TOKEN`
- **Done when:** the QA scanner's `env_missing_from_example` list contains only CI/test-only variables.

### PreD.5 Demo for the OpenAI contact `[O]`
- [ ] Record 90 seconds: in ChatGPT (developer mode connector) or Claude, add `https://www.artispreneur.com/mcp`, call `check_release_readiness`, then show the EPK agent building a kit on the site
- [ ] Send with a 3-line note: what it is, what was won, what you're building next (link `docs/28-artispreneur-os/README.md` if they want depth)
- **Done when:** sent. Log the reply in the CRM.

### PreD.6 Paper the people from the event `[A]`
- [ ] Advisor agreement (with IP assignment and vesting) for the data scientist, **before** any data access
- [ ] Investor conversation follows `docs/23-safe-agreement.md`; no promises before the 1
- [ ] OpenAI contact: relationship only (see thesis §6.3)
- **Done when:** signed or declined. Nobody touches code or data without paper.

---

## D1: Design (Oct 24 – Nov 7, 2026)

### D1.1 One registry, one source of truth `[N]`
- [ ] Create `registry/` at the repo root with `workspaces/`, `workflows/`, `packs/`
- [ ] Write JSON Schemas for the five contracts in `registry/schemas/`: `workspace.v1.json`, `agent.v2.json`, `skill.v1.json`, `workflow.v1.json` (the ledger lives in SQL), exactly as in `02-registry-spec.md`
- [ ] Extend `scripts/build-agents.ts` (do **not** write a second compiler):
  - [ ] Also read `agents/skills/*/skill.contract.json`, `registry/workspaces/*.json`, `registry/workflows/*.json`
  - [ ] Validate each against its schema; on failure, exit 1 with the file and field
  - [ ] Check cross-references: every agent skill exists, every workflow step's skill exists, every blueprint agent exists
  - [ ] Write `lib/registry/registry.generated.ts`
  - [ ] Keep `--check` mode (CI fails if the generated file is stale)
- [ ] Add `npm run registry:docs`, which regenerates `AGENTS_MASTER.md` and `AGENTS_INVENTORY.csv` from manifests
- [ ] Tests: `tests/registry.test.ts`, covering a bad contract (fails), a dangling skill ref (fails), and the good registry (passes)
- **Done when:** `npm run agents:build -- --check` passes; `AGENTS_MASTER.md` says "generated, do not edit" at the top; its counts match the folders.

### D1.2 Migrate the 12 legacy agents to Manifest v2 `[N]`
- [ ] For each folder in `agents/agents/`, create `agents/<slug>/manifest.json` (Rostr v2 + the v2 fields) and move `AGENT.md` content into `instructions.md`
- [ ] Replace model names with model classes; add `lib/ai/model-classes.ts` mapping class → gateway model id, read from env with defaults
- [ ] Delete `agents/manifests/agent-registry.yaml` once nothing reads it (`grep -rn agent-registry.yaml lib app scripts` is empty)
- **Done when:** the build compiles all 15 agents (12 + 3 existing v2); one place declares each.

### D1.3 Skill Contract v1 for the first 3 flagship skills `[N]`
- [ ] `epk-build`: write `skill.contract.json` pointing at `lib/epk/epk-builder-engine.ts`; split input/output schemas into `schemas/skills/`
- [ ] `create-split-sheet-agreement`: move the split math into `lib/skills/core/split-sheet.ts` (pure functions: shares sum to 100, writer/publisher halves, PRO fields) with 20 golden cases
- [ ] `distribution-readiness`: reuse the logic behind the MCP tool `check_release_readiness` in `lib/mcp/public.ts`; move it to `lib/skills/core/release-readiness.ts` so MCP and web share one function
- **Done when:** the 3 contracts validate; each core module has its own test file passing; the MCP tool and the web skill import the same function.

### D1.4 Ledger and workspace schema `[A]`
- [ ] Write `supabase/migrations/028_workspaces_and_ledger.sql`: `workspaces`, `workspace_members`, `workspace_installs`, `workspace_ledger` (from §1 and §5 of the spec)
  - [ ] RLS on every table; members-only `select`; **no** `update`/`delete` policies on the ledger
  - [ ] `append_ledger(...)`: a `security definer` function computing `hash = sha256(prev_hash || canonical row)` with a per-workspace advisory lock
  - [ ] `if not exists` / `drop policy if exists` everywhere (idempotent)
- [ ] Backfill plan (separate migration `029`): one personal **artist** workspace per existing user; add a nullable `workspace_id` to `desks`, `catalog_tracks`, `epk_packages`, `artist_contracts`, `artist_contacts`
- [ ] Tests: `tests/ledger.test.ts` (canonical hashing is stable; tampering breaks verification) + extend `tests/harness/ledger-sql.test.sh`
- **Done when:** migrations apply clean twice in a row on a fresh local DB (`supabase db reset`), and the chain verifier detects a hand-edited row.

### D1.5 UX flows `[P]`
- [ ] Sign-up: "Who are you?" (Artist · Label · Agency · Developer) → provisioning screen showing the agents being seated, live
- [ ] Workspace switcher (top-left) for people in more than one workspace
- [ ] Registry browser: `/app/registry` lists agents, skills and workflows with versions, owners and eval pass rates. Public read-only version at `/platform` for investors and developers
- [ ] Ledger timeline: `/app/trail`, filterable by workflow, with an export button
- [ ] Use the existing design system (`docs/redesign-v2/02-design-system.md`); no new UI kit
- **Done when:** clickable wireframes reviewed by 2 design partners (one artist, one label).

---

## D2: Develop (Nov 7, 2026 – Jan 15, 2027)

### D2.1 `runSkill()`: one runner for every surface `[N]`
- [ ] `lib/registry/run-skill.ts`: `runSkill(contractId, input, ctx)`
  1. Load the contract from `registry.generated.ts`
  2. Validate input against `input_schema` (zod from JSON Schema, or hand-written zod referenced by the contract)
  3. Check entitlement and metering (`lib/entitlements.ts`, `lib/budgets.ts`)
  4. Run `gates` (before_llm); on fail, return `{ status: "needs_input", missing }` and ledger `gate.blocked`
  5. Run the deterministic `core` steps
  6. Run `llm` steps via the model class (BYOK first if the user has a key, per `lib/ai/user-key.ts`)
  7. Validate output against `output_schema`
  8. `verifyCompletion()` with evidence; ledger `verification.receipt`, `artifact.created`, `cost.recorded`
- [ ] Tests: success, gate block, schema-invalid output (must fail, not save), budget exceeded
- **Done when:** the EPK web route (`app/api/epk/build`) calls `runSkill("epk-build", ...)` and its existing 148 tests still pass.

### D2.2 Workspace provisioning `[N]`
- [ ] `lib/registry/provision.ts`: `provisionWorkspace(blueprintId, ownerUserId)`, idempotent (same owner + type → same workspace)
- [ ] Writes `workspaces`, owner membership, `workspace_installs` for agents/skills/workflows, ledger `workspace.provisioned` with a receipt listing everything installed
- [ ] `POST /api/workspaces` (auth required, rate-limited) and `GET /api/workspaces`
- [ ] Blueprints: `registry/workspaces/artist.blueprint.json` and `label.blueprint.json` first
- **Done when:** a new account picks Label and sees 6 seated agents and a queued `roster-import` in under 60 seconds; running it twice doesn't duplicate anything.

### D2.3 Members and seats `[N]`
- [ ] Invite by email (Resend), roles from the blueprint, accept link
- [ ] Stripe seat quantity syncs with member count for label workspaces (`lib/stripe-tiers.ts`; the seat price already exists in `lib/tiers.ts`)
- [ ] Cross-account test: a member of workspace A can't read B (extend `docs/v1-launch-checklist.md` step 5)
- **Done when:** a 3-seat label workspace works end to end in Stripe test mode; the cross-account test passes.

### D2.4 Workflow runner `[P]`
- [ ] `lib/registry/run-workflow.ts`: compile each step into a ROSTR `Manifest` and run it through the existing hub (`lib/rostr/hub.ts`), honouring `for_each`, `approval`, `budget_usd`, `on_failure`
- [ ] Register `first-win@1` and `roster-import@1`
- [ ] Approvals: pending approvals show in the workspace; granting writes `approval.granted` and resumes
- **Done when:** `roster-import` with 3 test artists finishes with 3 EPK drafts, at least one recorded gate block (an artist with no booking email), and a weekly win plan, all in the ledger.

### D2.5 Document Trail export `[P]`
- [ ] `GET /api/workspaces/:id/trail?format=json|csv|pdf` (members only)
- [ ] Verify the hash chain during export; if broken, say so at the top of the export. Never hide it.
- [ ] PDF via the existing export tooling (`lib/export/`)
- **Done when:** a label design partner downloads a trail and can follow it without help.

### D2.6 ChatGPT App + MCP parity `[O]`
- [ ] The MCP server (`lib/mcp/public.ts`, `lib/mcp/registry.ts`) generates its tool list from contracts where `surfaces` includes `"mcp"`, instead of a hand-written list
- [ ] Public tools stay anonymous and stateless (no PII, as today). Authed tools need account linking (OAuth) and run through `runSkill` with the user's workspace
- [ ] Build the ChatGPT App on the Apps SDK over the same MCP server; add result widgets for the EPK preview and the split sheet
- [ ] Follow the OpenAI app submission guidelines: privacy policy URL, minimal data, test credentials for reviewers, directory metadata
- [ ] Tests: `tests/mcp.test.ts` asserts the tool list equals the contracts with the `mcp` surface
- **Done when:** the app is submitted in the OpenAI Developer Platform; the review status is tracked in `docs/chatgpt-app-release.md`.

### D2.7 Remaining 7 flagship IP skills `[P]`
- [ ] Convert in this order: `release-plan`, `royalty-readiness`, `budget-planning`, `directory-search`, `booking-outreach`, `catalog-import`, `weekly-win-plan` (table in `02-registry-spec.md` §3)
- [ ] Each one: contract + schemas + core module in `lib/skills/core/` + golden cases + eval floor 95%
- **Done when:** 10 of 10 validate in CI and run on web + MCP.

---

## D3: Deploy (Jan 15 – Feb 15, 2027)

### D3.1 Ship to production behind a flag `[N]`
- [ ] `ARTISPRENEUR_OS_ENABLED` flag; on for design partners first
- [ ] Apply migrations 028/029 to production (snapshot first; point-in-time recovery on)
- [ ] Run the cross-account test on production with 2 fresh test accounts
- **Done when:** the flag is on for 10 design partners for 7 days with no Sentry errors from the new code.

### D3.2 ChatGPT App goes live `[O]`
- [ ] Answer review feedback; publish; add a deep link on the site
- [ ] PostHog: track `surface = chatgpt_app` on every run
- **Done when:** listed in the directory; the first 100 runs from ChatGPT are recorded.

### D3.3 Label design partners `[P]`
- [ ] 3 labels or management companies (from the directory, plus your network)
- [ ] Each runs `roster-import` on real artists and exports a trail
- **Done when:** 3 labels active weekly; 1 pays for seats.

### D3.4 Developer preview `[O]`
- [ ] Publish `@artispreneur/skills` (an npm package exporting Agents SDK function tools that call `/api/v1/skills/:id/run` with a developer key)
- [ ] Developer workspace blueprint + `publish-first-skill@1` workflow
- **Done when:** one external developer (start with the people from the competition) calls a skill from their own code.

---

## D4: Debug (Feb 15 – Mar 31, 2027, then ongoing)

### D4.1 Evals in CI `[N]`
- [ ] Every flagship skill's golden cases run in `npm test`; LLM-graded checks run nightly via `npm run evals` (Langfuse traces)
- **Done when:** a PR that drops any skill below 95% fails CI.

### D4.2 Cost and margin `[A]`
- [ ] Weekly: AI cost per verified deliverable from `rostr_usage_ledger`; target < $0.25
- [ ] Move expensive steps to cheaper model classes where evals still pass
- **Done when:** gross margin per workspace ≥ 75% for 4 straight weeks.

### D4.3 Activation and retention fixes `[P]`
- [ ] Weekly review of the funnel (`04-kpi-tracking.md`); fix the single worst step each week
- **Done when:** activation ≥ 40% and W4 ≥ 25% (the game plan "1" boxes).

### D4.4 Acquirability scorecard `[O]`
- [ ] On the 1st of each month, update `08-openai-acquisition-thesis.md` §5 (one line per row: on track / behind / done)
- **Done when:** it's a habit. Three months in a row, it's updated on the 1st.
