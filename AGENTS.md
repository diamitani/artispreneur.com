# AGENTS.md — working agreement for every agent session in this repo

Read this before touching anything. It exists so every session (human, Claude
Code, Codex, Instinct, or a future harness worker) starts oriented and does
not re-learn the rules by breaking them.

## What this is

Artispreneur (www.artispreneur.com) is an AI-powered business platform for
independent music artists: AI manager agents ("Ask Artie"), a skills
marketplace, EPK builder, Vault Contracts, industry directory, and Academy.
Owner: Patrick Diamitani.

## The product bar (Patrick's standing rules, non-negotiable)

1. **No mock data, ever.** No fake stats, demo artists, placeholder numbers,
   invented "setup complete" states, or sample content presented as real.
   If data is missing, say so and show the empty state.
2. **Everything must work.** No dead buttons, no stub flows presented as
   finished. A skill either executes end to end or is clearly labeled with
   what it does not do.
3. **No invented facts in artist-facing output.** EPKs, bios, contracts, and
   drafts are built only from facts the artist supplied. Numbers, names,
   titles, links, and contact details must re-derive from those facts. The
   deterministic checker in `lib/rostr/verification.ts` (`checkDraft`,
   `unsourcedNumbers`, `unsourcedClaims`) enforces this on harness drafts;
   extend it rather than routing around it.
4. **Drafts are drafts until the artist approves them.** Every agent
   completion-criteria set includes the human-review criterion
   (`lib/rostr/pal.ts` → `HUMAN_REVIEW_CRITERION`). Never remove it, and
   never let a receipt read "complete" without it.
5. **Build before branding.** Working product first; polish and promotion
   after it works.

## Stack and map

- Next.js 14 (App Router) on Vercel; Supabase (auth + Postgres + RLS);
  Stripe + RevenueCat billing; Vercel AI Gateway for models; Langfuse,
  Sentry, PostHog for observability.
- `cloudflare/` **the one agent runtime**, a single Cloudflare Worker
  (`artispreneur-agents`): one main agent, Artie, with 58 specialists
  (`cloudflare/agents/artie/`), ticketed fact-checked draft runs, and durable
  background jobs (`cloudflare/src/jobs/`). Read `cloudflare/README.md` and
  `cloudflare/FORMAT.md` first. Deploys and the app flags that switch traffic to
  it wait for Patrick (see `cloudflare/DEPLOY.md`).
  **Do not add a second agent runtime** (another Worker, a stub dispatcher, a
  local fallback that reports "completed"). Agent work runs here or it does not
  run; extend this Worker instead. Live chat streaming stays in `app/api/chat`
  and hands long work to this Worker via `lib/agent/long-run.ts`.
- `lib/royalties/runner/` **the one browser-automation path** (Playwright
  over CDP on Cloudflare Browser Run) for PRO, IRS EIN and LLC sign-up forms;
  `lib/agent/page-reader.ts` the one page-reading chain (direct → Firecrawl →
  Apify). Setup and keys: `docs/automation-setup.md`. Do not add a second
  browser tool (Selenium, a local script) next to them.
- `app/` pages and API routes · `lib/` business logic · `lib/rostr/` the
  agentic harness (skill registry, PAL manifest gate, text worker,
  verification) · `lib/epk/` deterministic EPK engine · `agents/<slug>/`
  the compiled no-tool review agents · `supabase/migrations/` schema, in
  order · `tests/` the test harness · `docs/00-game-plan-one-must-act.md`
  the master plan (read it before big decisions).

## Commands

```bash
npm install
cp .env.example .env.local   # fill in values; never commit real keys
npm run dev

npx tsc --noEmit             # typecheck (CI runs this)
npm run lint
npm test                     # full harness + skill test chain
npm run agents:build         # regenerate lib/rostr/agents.generated.ts after editing agents/<slug>/
npm run agents:build -- --check   # CI check that the generated file is fresh

cd cloudflare && npm install && npm run verify   # Cloudflare agents: format, types, tests, offline evals
cd cloudflare && npm run smoke                   # end-to-end on the Workers runtime: draft runs + background jobs (mock gateway and app)
```

## Hard rules for changes

- **Entitlements fail closed.** Paid skills check purchase/subscription/
  preview before any model call; on uncertainty, refuse, don't comp.
- **Never commit secrets.** `.env*` is git-ignored; keep it that way. Check
  diffs for keys before committing.
- **`lib/rostr/agents.generated.ts` is generated.** Edit `agents/<slug>/`
  (instructions.md, skills/<skill>.md, manifest.json), then run
  `npm run agents:build`. Never hand-edit the generated file.
- **Agent manifests stay narrow.** `allowedTools` is read-only-only until
  tool files ship; `maxSteps` ≤ 12; human review criterion always present.
  `validateAgentManifest` in `lib/rostr/pal.ts` rejects anything wider.
- **Migrations are additive and ordered.** New schema goes in a new numbered
  file in `supabase/migrations/`; production migrations are applied by
  Patrick, never silently by an agent.
- **Tests are part of the change.** Extend the closest `tests/` file and
  keep `npm test` green. If you touch verification logic, run the claims
  and agents tests at minimum.

## PR conventions

- Branch from `main`, open a PR, let CI run (lint → typecheck → build).
- Commits are signed as Patrick Diamitani <patrick.diamitani@gmail.com>
  with the agent as co-author (`Co-Authored-By`), per his standing grant.
- Production deploys, production DB migrations, and merges that ship to the
  live site wait for Patrick's explicit word. Opening the PR and reporting
  is the agent's job; saying "merge" is his.

## Where to look first

- Master plan and scorecard: `docs/00-game-plan-one-must-act.md`
- Harness architecture: `docs/28-artispreneur-os/`
- Skill contracts: `lib/rostr/skills.ts` + `lib/rostr/skill-registry.json`
- Launch checklist: `docs/v1-launch-checklist.md`
- Runbook: `docs/22-runbook.md`
