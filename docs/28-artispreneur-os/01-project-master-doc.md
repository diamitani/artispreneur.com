# I · Project Master Doc: Artispreneur OS

| | |
| --- | --- |
| **Project** | Artispreneur OS: provisioned agent workspaces, IP skills, workflow ledger |
| **Owner / P&L** | Patrick Diamitani |
| **Status** | Planned. PreD started Oct 17, 2026 (QA fixes on branch) |
| **Timeline** | PreD Oct 17 → D4 Mar 31, 2027. 3-year arc to Oct 2029 |
| **Source of truth for design** | [`02-registry-spec.md`](02-registry-spec.md) |

---

## 1. Overview

**In plain words:** Artispreneur already has an AI manager (Artie), 12 specialist agents, 51 skills, a catalog system, contracts, a directory of 41,810 industry contacts, and an EPK agent that just won a Grok bot competition. This project gives all of that **one clean structure**, so it can serve every kind of customer correctly and anyone (a label, a developer, an investor, an acquirer) can understand it fast.

**Business use case:** move from "an app for independent artists" to **"the operating system for the business side of music"**. Each customer type gets a workspace that sets itself up for them. Every skill is a piece of owned IP that can be sold per use, through the website, an API, MCP, a ChatGPT App and the OpenAI Agents SDK. Every action leaves a receipt. That's what labels pay seats for, what developers build on, and what an acquirer can value.

**Reference patterns we're borrowing:**
- **OpenAI harness engineering:** humans steer, agents execute. The repo is the single source of truth, docs are generated from it, and agents get logs and tests so they can check their own work. Artispreneur OS applies this to *product agents*, not just coding agents.
- **Meta Muse Spark:** one orchestrator running several specialist sub-agents in parallel. That's Artie plus the seated agents; workflows make the parallel routes explicit.

## 2. Project goals (KPIs & reporting)

- **North star:** verified deliverables per active workspace per week (VDW). Full tree in [`04-kpi-tracking.md`](04-kpi-tracking.md).
- **Outcome goals:**
  1. Any customer type gets a correctly provisioned workspace in < 60 s, with a receipt.
  2. 10 flagship skills meet Skill Contract v1 (schemas, deterministic core, ≥95% evals, 5 surfaces).
  3. Every run is in a hash-chained, exportable ledger.
  4. The ChatGPT App is live in the directory.
  5. Registry drift: 5 conflicting sources → 1.
- **Execution metrics:** # skill runs, # workflow runs, # approvals, # trail exports, # MCP calls, # developer keys.
- **Milestones:** PreD Oct 24 · D1 Nov 7 · D2 slice 1 Dec 15 · D3 Jan 31 · D4 Mar 31.

## 3. KPI reporting framework

| Item | Answer |
| --- | --- |
| Reporting platforms | Admin console (exists, add a Platform tab), PostHog (funnels), Stripe (revenue), GitHub Actions (evals), Langfuse (traces), a monthly spreadsheet scorecard |
| Source → display | `workspace_ledger` + `rostr_usage_ledger` → admin console; PostHog events → funnels; Stripe → MRR; CI → eval pass rates |
| KPI types | Revenue generated (MRR, seats, metered runs), time saved (label value report: est. minutes saved × runs), productivity increased (VDW), money saved (AI cost per deliverable) |
| Cadence | Daily 2-min check · weekly Monday 20-min review · monthly scorecard on the 1st (alongside the game plan) |
| Dashboard architecture | No new BI tool before the 1. Admin console + PostHog + Stripe. Customers get a generated "value report" in label workspaces |
| Milestones / wins | See §2 and `04-kpi-tracking.md` |
| **P&L ownership** | **Patrick Diamitani owns the P&L and is accountable for success or failure.** Build quality is owned by the technical co-founder once hired (until then, Patrick plus build agents under the handoff guardrails) |

## 4. Features

| # | Feature | NPAO | 4Ds phase |
| --- | --- | --- | --- |
| F0 | QA fixes live + Grok EPK agent on | N | PreD |
| F1 | Single registry (compiler + schemas + generated docs) | N | D1 |
| F2 | Agent Manifest v2 for all agents, model classes | N | D1 |
| F3 | Skill Contract v1 (3 flagship skills first) | N | D1 |
| F4 | Workspaces + ledger schema (migration 028/029) | A | D1 |
| F5 | `runSkill()`: one runner, every surface | N | D2 |
| F6 | Workspace provisioning (artist, label) | N | D2 |
| F7 | Members, roles, seats | N | D2 |
| F8 | Workflow runner + 6 registered workflows | P | D2 |
| F9 | Document Trail export | P | D2 |
| F10 | ChatGPT App + MCP generated from contracts | O | D2–D3 |
| F11 | 7 more flagship IP skills | P | D2 |
| F12 | Agency + developer blueprints, `@artispreneur/skills` SDK | O | D3 |
| F13 | Evals in CI, cost and margin tuning | N / A | D4 |
| F14 | Registry browser (`/app/registry`, public `/platform`) | P | D1–D2 |
| F15 | Aggregate, consented insights product (data buyers) | O | after the 1 (2028) |

## 5. End users

| Type | Est. count (12 mo) | Technical level | Primary surface |
| --- | --- | --- | --- |
| Independent artists | thousands (game plan: 5,000 paying by Oct 2027) | Low | Web, ChatGPT |
| Labels / managers | 100–400 seats | Low–medium | Web |
| Agencies / PR | dozens | Low–medium | Web |
| Developers | 10–25 | High | API, MCP, SDK |
| ChatGPT users | unknown, the test | Low | ChatGPT App |
| Internal (Patrick, advisors) | 1–4 | Medium | Admin console, registry |

## 6. Tech stack

**Production:** Next.js 14 (App Router) on Vercel · Supabase (Postgres, Auth, RLS, Storage) · Vercel AI Gateway + BYOK (OpenAI, xAI Grok, Anthropic, Groq starter) · ROSTR runtime (`lib/rostr`) · Stripe + Stripe Connect + RevenueCat · Resend · Sentry · PostHog · Langfuse · public MCP server (`/mcp`).

**Development / staging:** Vercel preview deployments per PR · local Supabase (`supabase start`, `supabase db reset`) · Stripe test mode · Playwright (`npm run test:e2e`) · CI: lint → typecheck → test → build.

**Key Sheet** (where secrets live; never the values):

| Secret | Lives in |
| --- | --- |
| Supabase URL, anon key, service role key | Vercel → Project → Environment Variables; Supabase → Project Settings → API |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `STRIPE_THIN_WEBHOOK_SECRET`, `STRIPE_SUBSCRIPTION_PRICE_ID` | Vercel env; Stripe dashboard → Developers |
| `REVENUECAT_WEBHOOK_SECRET`, `CATANA_WEBHOOK_SECRET` | Vercel env |
| `BYOK_ENCRYPTION_KEY`, `ARTISPRENEUR_BYOK_ENABLED`, `GROQ_API_KEY`, `ARTISPRENEUR_STARTER_MODEL`, `ARTISPRENEUR_XAI_MODEL` | Vercel env (see `docs/byok-rollout.md`) |
| AI Gateway key | Vercel env; Patrick's Drive "api keys" sheet (the source the QA skill reads) |
| `RESEND_API_KEY`, Sentry DSN, PostHog key, Langfuse keys | Vercel env |
| OpenAI Developer Platform (ChatGPT App submission) | Patrick's OpenAI account (to create) |

**Data resources:** `supabase/migrations/` (schema) · `lib/rostr/skill-registry.json` (skills today) · `content/` (directory, contracts library, courses) · `docs/label-agents/roster.seed.yaml` (15 label roles) · `docs/public-mcp.md` · `docs/chatgpt-app-release.md` · OpenAI Apps SDK and Agents SDK docs · Supabase docs.

**IP rule:** every skill contract names its `ip.owner` and `license`. Third-party skills are rev-share under a developer agreement. Contributors sign IP assignment before touching code.

## 7. Build plan

Summary only; every step is in [`06-build-guide.md`](06-build-guide.md).

| Phase | Dates | Ships |
| --- | --- | --- |
| PreD | Oct 17–24, 2026 | QA fixes merged, Grok agent on, migration numbering fixed, env docs, OpenAI demo sent, people papered |
| D1 Design | Oct 24 – Nov 7 | Registry compiler + 5 contracts, 15 agents on Manifest v2, 3 IP skills, ledger + workspace migrations, UX wireframes |
| D2 Develop | Nov 7 – Jan 15, 2027 | `runSkill`, provisioning, seats, workflows, trail export, ChatGPT App submitted, 10 IP skills |
| D3 Deploy | Jan 15 – Feb 15 | Flag on for 10 design partners, ChatGPT App live, 3 label partners, developer preview |
| D4 Debug | Feb 15 – Mar 31, then ongoing | Evals gate CI, margin ≥ 75%, activation ≥ 40%, W4 ≥ 25% |

## 8. Deployment plan

- **Method:** PR → CI → Vercel preview → merge to `main` → Vercel production. Never deploy by hand.
- **Flags:** `ARTISPRENEUR_OS_ENABLED` gates all new surfaces; `ARTISPRENEUR_BYOK_ENABLED` gates the Grok agent.
- **Database:** snapshot first; apply migrations in order with `supabase db push` (after PreD.3 fixes numbering); dry-run first.
- **Rollback:** Vercel "Promote previous deployment" (instant). Migrations are additive (new tables, nullable columns), so rolling back code doesn't need a down-migration. Turning the flag off hides the new UI.
- **Access control:** RLS on every new table; ledger writes only through the security-definer function; admin routes check `profiles.role` (migration 020).

## 9. Testing plan

| Test type | What | Pass criteria |
| --- | --- | --- |
| Unit / golden cases | Every IP skill's core module | 100% of golden cases |
| Contract tests | Registry compiler: bad contract, dangling refs, stale output | Build fails on each |
| Evals | LLM steps per skill (Langfuse, nightly) | ≥ 95% per skill |
| Security | Cross-account (workspace A vs B), unauthenticated route sweep (QA scanner), ledger tamper detection | 0 leaks, 0 open routes, tamper detected |
| MCP | Tool list = contracts with the `mcp` surface; protocol validity (`tests/mcp.test.ts`, now in `npm test`) | Pass |
| End-to-end | Playwright: sign up → pick Label → provision → roster-import → export trail | Pass on every PR touching `lib/registry` |
| Backend QA | jev-backend-qa full pass before each phase gate (D2→D3, D3→D4) | Verdict PASS or WARN with no blockers |

**Definition of done (any feature):** CI green · tests for the new behaviour · ledger events written · docs regenerated (`registry:docs`) · no invented facts in any customer-facing output.

## 10. Tools & scripts

| Tool / script | Version / location | Purpose | Trigger |
| --- | --- | --- | --- |
| `scripts/build-agents.ts` | repo, `npm run agents:build` | Compile manifests + contracts → `lib/registry/registry.generated.ts`; `--check` in CI | prebuild, CI |
| `npm run registry:docs` (new) | `scripts/build-registry-docs.ts` | Generate `AGENTS_MASTER.md`, `AGENTS_INVENTORY.csv` | after registry changes |
| `npm test` | `package.json` | All unit/contract/MCP tests | every PR |
| `npm run evals` | `scripts/evals/run.ts` | LLM evals | nightly |
| `npm run test:e2e` | Playwright | Core loop | PRs touching flows |
| QA scanner | `backend_checks.py` (session scratchpad; move to `scripts/qa/` if you want it in-repo) | Secrets, open routes, RLS, migrations, env drift | before each phase gate |
| Supabase CLI | latest | Migrations, local DB | D1+ |
| OpenAI Apps SDK / Agents SDK | current | ChatGPT App, SDK package | D2.6, D3.4 |
| **Proposed sub-skill (H):** `skill-contract-lint` | not built (waiting for your yes) | A Claude skill that reviews a new skill folder against Skill Contract v1 and writes the missing schema, golden cases and contract | When adding any skill |

## 11. Documentation needed

| Doc | Audience | Owner | Status |
| --- | --- | --- | --- |
| This package (`docs/28-artispreneur-os/`) | Patrick, build agents, advisors | Patrick | ✅ drafted |
| Registry spec | Engineers, developers, diligence | Lead engineer | ✅ v1 |
| Generated `AGENTS_MASTER.md` | Everyone | Generated | ⏳ D1.1 |
| Public `/platform` page | Investors, developers, OpenAI contact | Patrick | ⏳ D1.5 |
| Developer docs (`@artispreneur/skills`, API, MCP) | Developers | Lead engineer | ⏳ D3.4 |
| ChatGPT App privacy policy + listing copy | OpenAI reviewers, users | Patrick | ⏳ D2.6 |
| Label onboarding guide | Label customers | Patrick | ⏳ D3.3 |
| Advisor agreement + IP assignment | Event contacts | Patrick (+ lawyer) | ⏳ PreD.6 |
| QA report (Oct 17) | Patrick | QA agent | ✅ (session scratchpad) |

## 12. Next steps

**First Necessity:** merge the QA fixes (PR from `claude/pensive-franklin-65hnmy`) and turn the Grok EPK agent back on in production.

Then, in order:
1. PreD.3: fix duplicate migration numbers (needs your Supabase access)
2. PreD.5: send the OpenAI contact the 90-second MCP + EPK demo
3. PreD.6: advisor agreement to the data scientist; intro call with the investor
4. D1.1: registry compiler (start the build agent with [`07-execution-handoff.md`](07-execution-handoff.md))
5. Start the technical co-founder search (game plan multiplier #2)

## 13. Collaborators

| Role | Who |
| --- | --- |
| **Owner** | Patrick Diamitani |
| **Manager / accountable** | Patrick Diamitani |
| **Builders** | Build agents (Claude Code under the handoff guardrails); technical co-founder (to recruit) |
| **Team / advisors (proposed)** | Data scientist from the event (evals + data advisor, after paper); investor / math student from the event (pricing and metering model; investment only per the SAFE doc, after the 1) |
| **Relationship (not a collaborator)** | OpenAI office lead from the event: demos and introductions only (see thesis §6.3) |
| **Design partners** | The 2 organic Bing sign-ups, 3 labels (D3.3), 10 artists |
| **ELT / function** | Founder-led. No ELT yet |

## 14. PRD

**Problem.** Artispreneur's capabilities are real but scattered. Agents are declared in five places that disagree, most skills are prompt text with no contract, there's no per-customer record of what ran, and every customer type gets the same artist-shaped setup. Labels can't run a roster on it, developers can't build on it, and an acquirer can't value it.

**Solution.** Four building blocks (Workspace Blueprints, Agent Manifests v2, Skill Contracts v1 as IP functions, Workflow Specs) compiled from the repo into one registry, run by one `runSkill()` that writes to one hash-chained ledger, and exposed on five surfaces.

**In scope.**
- Registry compiler, 5 contracts, generated docs
- Artist and label workspaces (D2); agency and developer (D3)
- 10 flagship IP skills, 6 workflows
- Ledger + Document Trail export
- MCP generated from contracts; ChatGPT App; `@artispreneur/skills` preview
- Seats and metering on existing Stripe

**Out of scope (this project).**
- New AI models or music generation
- Data/insights product for third parties (after the 1, 2028)
- Mobile app changes
- Rewriting existing UI outside the new flows
- Fundraising (governed by the game plan)

**Success criteria.**
- New workspace provisioned correctly in < 60 s, every time (idempotent)
- 10/10 flagship skills validate and pass ≥ 95% evals in CI
- Ledger chain verifies on every export; 0 tamper misses in tests
- ChatGPT App listed; first 100 runs from ChatGPT recorded
- 3 label design partners active weekly; 1 paying
- Registry drift = 1 source of truth

**Non-functional requirements.**
- **Security:** RLS on every table; cross-account test passes; no secrets in logs or the ledger (input hashes only)
- **Reliability:** idempotent provisioning and migrations; workflow steps resumable after approval
- **Performance:** skill run p95 < 30 s for deterministic-plus-one-LLM-step skills; provisioning < 60 s; pages < 1 s (fix `/directory` at 3–6 s)
- **Cost:** AI cost per verified deliverable < $0.25; budgets hard-stop per workspace
- **Honesty:** ART-27 everywhere. No invented stats, quotes, reviews, sellers or reception claims
- **Portability:** model classes, not model names; any skill callable outside the web app

**Risks.**

| Risk | Likelihood | Impact | Mitigation |
| --- | --- | --- | --- |
| Solo founder can't build it all | High | High | Build agents with strict guardrails; recruit a technical co-founder now |
| Scope creep before reaching the 1 | High | High | Game plan rule: PreD and core-loop items first; D3 only after the 1's boxes A–D |
| OpenAI builds the music business layer itself | Medium | High | Own the IP cores, label relationships and consented catalog data they can't copy quickly; be their best app first |
| ChatGPT App rejected or slow review | Medium | Medium | Follow the guidelines exactly; MCP works in Claude and Cursor meanwhile |
| Migration numbering breaks a deploy | Medium | High | PreD.3 before any new migration |
| Contributor IP disputes (the Windsurf lesson) | Low–medium | Very high | Paper before access; `ip.owner` on every contract |
| Model vendor lock-in or price change | Medium | Medium | Model classes + BYOK + AI Gateway |
