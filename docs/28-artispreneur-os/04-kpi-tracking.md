# C · KPI & Tracking: Artispreneur OS

## North star

> **Verified deliverables per active workspace per week (VDW).**
> A *verified deliverable* is an artifact whose verification receipt has `complete: true` (`lib/rostr/verification.ts`). Model output alone doesn't count.

Why this one: it moves only when real customers get real, checked work done. That's the core loop from the game plan, and the thing an acquirer's diligence will test. It can't be gamed with sign-ups or chat volume.

| | Baseline (Oct 17 2026) | Target Dec 31 2026 | Target Jun 30 2027 | Target Dec 31 2027 |
| --- | --- | --- | --- | --- |
| VDW | not measured (no ledger yet) | measured, ≥ 1.0 | ≥ 2.0 | ≥ 3.0 |

## KPI tree

```
VDW (north star)
├── Acquisition
│   ├── New workspaces / week, by type (artist · label · agency · developer)
│   ├── Organic share of sign-ups (game plan: "without a personal favor")
│   └── ChatGPT App installs → linked accounts
├── Activation
│   ├── % new workspaces with a verified deliverable in 24h        target ≥ 40%
│   └── Time from sign-up to first verified deliverable             target < 10 min
├── Retention
│   ├── Week-4 returning workspaces                                  target ≥ 25%
│   └── Label seat net revenue retention                             target > 120% (2027+)
├── Revenue
│   ├── Paying customers (game plan box E: 10)                       Dec 2026
│   ├── MRR by tier (Free / All-Access / Label seats)
│   ├── Metered skill-run revenue
│   └── Developer rev-share paid out (marketplace health)
├── Quality (the IP)
│   ├── Skills meeting Skill Contract v1                             0 → 10 flagship by Jun 2027
│   ├── Eval pass rate per skill (CI)                                ≥ 95% each
│   ├── Gate blocks per 100 runs (healthy = caught, not hidden)
│   └── Invented-claim incidents (ART-27)                            0, always
├── Unit economics
│   ├── AI cost per verified deliverable                             < $0.25
│   └── Gross margin per workspace                                   ≥ 75%
└── Platform / acquirability
    ├── Registry drift: facts declared in >1 place                    5 → 1 source of truth
    ├── Ledger chain verification failures                            0
    ├── External developers calling skills (MCP + SDK)                0 → 25 by Dec 2027
    └── ChatGPT directory rank in music category                      tracked monthly
```

## Execution metrics (counted, not judged)

| Metric | Source | Cadence |
| --- | --- | --- |
| # skill runs (by skill, surface, workspace type) | `rostr_usage_ledger` + `workspace_ledger.event = 'skill.invoked'` | daily |
| # workflow runs started / finished / failed | `workspace_ledger` (`workflow.*`) | daily |
| # approvals requested / granted / denied | `workspace_ledger` (`approval.*`) | weekly |
| # Document Trail exports | `workspace_ledger` (`export.created`) | weekly |
| # MCP tool calls (public + authed) | `/mcp` logs → PostHog event `mcp_tool_called` | daily |
| # active developer keys | `gpt` keys + SDK keys | weekly |

## Reporting framework

| KPI | KPI type | Source | Display | Cadence |
| --- | --- | --- | --- | --- |
| VDW | Productivity increased (for customers) | `workspace_ledger` receipts | Admin console card + weekly email | Weekly |
| Activation 24h | Revenue generated (leading) | PostHog funnel + ledger | PostHog funnel | Daily |
| W4 retention | Revenue generated (leading) | PostHog cohorts | PostHog | Weekly |
| MRR / seats | Revenue generated | Stripe | Stripe dashboard + admin console | Daily |
| AI cost per deliverable | Money saved (margin) | `rostr_usage_ledger` + AI Gateway spend | Admin console | Weekly |
| Eval pass rates | Quality | CI (`npm test` + evals) + Langfuse | GitHub Actions summary | Every PR |
| Hours saved per label seat | Time saved | Estimated per skill (contract field `est_minutes_saved`) × runs | Label workspace "value report" | Monthly |
| Acquirability scorecard | Strategic | `08-openai-acquisition-thesis.md` §5 | This doc | Monthly (1st of month, with the game plan scorecard) |

### Daily / weekly / monthly

- **Daily (2 min):** Sentry errors, sign-ups by type, skill runs, failed runs, AI spend.
- **Weekly (Monday, 20 min):** VDW, activation, approvals, top 3 failing skills (from gate blocks and eval drops), the one thing to fix.
- **Monthly (1st, 1 hour):** game plan scorecard, MRR, W4 retention, cost per deliverable, acquirability scorecard, registry drift (should be 0).

### Dashboard architecture

1. **Admin console** (`app/(app)/admin`, exists): add a "Platform" tab reading `workspace_ledger` + `rostr_usage_ledger` through server routes (service role, admin only).
2. **PostHog** (exists): funnel `workspace_provisioned → first_skill_run → first_verified_deliverable → checkout_started → paid`, broken down by `workspace_type` and `surface`.
3. **Customer-facing value report** (label workspaces): "This month your team ran 412 skills, shipped 38 verified deliverables, and saved an estimated 61 hours." Generated from the ledger. This is also the label renewal tool.
4. **No new BI tool** until the 1 is reached. Spreadsheets are fine for the monthly scorecard.

## Milestones, wins, goals

| Date | Milestone | Win condition |
| --- | --- | --- |
| Oct 24 2026 | PreD done | QA fixes live, Grok EPK agent on, OpenAI contact has the demo |
| Nov 7 2026 | D1 done | All five contracts merged; registry compiles; drift = 1 source |
| Dec 15 2026 | D2 slice 1 | Ledger live, artist workspace provisioning, 3 IP skills, ChatGPT App submitted |
| Jan 31 2027 | D3 | Label workspace with 3 design-partner labels; Document Trail export used by a real label |
| Mar 31 2027 | D4 | 10 flagship IP skills; eval pass ≥ 95%; VDW ≥ 2.0 |

## Profit & Loss ownership

| | Owner |
| --- | --- |
| **P&L: accountable for success or failure** | **Patrick Diamitani** (founder, CEO) |
| Platform build quality (registry, ledger, evals) | Technical co-founder / lead engineer (to be hired; until then, Patrick plus build agents under the guardrails in `07-execution-handoff.md`) |
| Label revenue line | Patrick (until the first sales hire) |
| Developer / ChatGPT channel | Patrick (until a DevRel or partnerships hire) |
| Data and evals quality | Advisor candidate: the NielsenIQ data scientist (advisor agreement first; advisory only, no P&L) |

Credit for wins goes to whoever owns the line. Misses are owned by Patrick, at the P&L level, every month in the scorecard.
