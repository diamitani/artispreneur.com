# C. KPI and Tracking

North-star outcome: an artist gets real, verified, approved work done in the first session and pays for it.

Rule: baselines below are counts observed on 2026-12-02 (Supabase table estimates, not exact). Targets are `[Patrick to set]`. No target was invented.

## KPI tree

| KPI | Type | Baseline (observed) | Target | Source | Cadence |
|---|---|---|---|---|---|
| Signed-up artists | growth | 28 profiles | [Patrick to set] | `profiles` | daily |
| Paying customers / purchases | revenue generated | 1 purchase, 4 `stripe_events` | [Patrick to set] | `purchases`, Stripe | daily |
| MRR | revenue generated | UNVERIFIED (Stripe not inspected) | [Patrick to set] | Stripe | weekly |
| First-session completion (artist approves a first draft) | activation | UNVERIFIED (not instrumented) | [Patrick to set] | PostHog + `service_runs` | weekly |
| Service runs | productivity | 270 `service_runs` (all-time estimate) | [Patrick to set] | `service_runs` | daily |
| EPKs built | productivity | 5 `epk_packages` | [Patrick to set] | `epk_packages` | weekly |
| Contracts created | productivity | 5 `artist_contracts` | [Patrick to set] | `artist_contracts` | weekly |
| AI cost per run vs credit price | money saved or lost | UNVERIFIED | margin target 30% (coded) | Langfuse, `credit_ledger` | weekly |
| Fabricated-claim rate in agent output | quality | UNVERIFIED (no metric) | 0 | `checkDraft` results | per run |
| Production errors (24h) | reliability | 5 runtime error groups, 19 Postgres errors | 0 recurring | Vercel, Supabase logs | daily |
| QA blockers open | health | 2 (candidates) | 0 | this audit's QA report | per release |
| Repo-to-prod migration drift | health | about 60 tables absent | 0 | `list_migrations` vs repo | per release |

## Execution metrics

Runs, users, requests, reports: `service_runs` (270), `agent_events` (6,681), `chat_message_usage` (42 rows), `visitors` (894), `desk_messages` (427). Instrument first-session completion before setting a target.

## Reporting framework

| Layer | Platform | Source to display | KPI type |
|---|---|---|---|
| Revenue | Stripe dashboard (primary), HubSpot (optional) | purchases, subscriptions | revenue generated |
| Product usage | PostHog | events, funnels | productivity |
| AI quality and cost | Langfuse | traces, cost per run | money saved or lost |
| Reliability | Sentry, Vercel runtime errors, Supabase logs | errors | time saved (less firefighting) |
| Health | this audit's QA scan, rerun each release | findings.json | quality |

Dashboard architecture recommended: one weekly Excel or HTML artifact fed by Supabase counts and Stripe exports; do not build a custom dashboard until the baselines are instrumented.

Cadence: daily (signups, purchases, errors), weekly (activation, MRR, cost per run, QA), monthly (migration drift, doc freshness, pricing review).

## Milestones

| Milestone | Done when |
|---|---|
| M1 No fake surfaces | No visible success state without a real event; fabricated endpoints removed or gated |
| M2 Prod equals repo | Missing migrations applied by Patrick; advisor errors cleared |
| M3 Truth enforced | `checkDraft` on chat saves; save gate fails closed; mock-data guard test exists |
| M4 Docs true | AGENTS.md, pricing docs, MCP docs match code |
| M5 First measured funnel | Activation and MRR baselines recorded |

## Profit and loss ownership

Patrick Diamitani owns revenue, cost and product-truth outcomes and takes credit or accountability for them. Agent sessions are accountable for following the Execution Handoff guardrails.
