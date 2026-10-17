# Artispreneur OS: POP project package

> **Project:** Artispreneur OS: provisioned agent workspaces, IP skills, and a workflow ledger
> **Owner / P&L:** Patrick Diamitani
> **Written:** October 17, 2026 (the day after the Grok bot competition win)
> **Planner:** POP (Project Output Planner) v2, persona `patrick`
> **Serves:** [`docs/00-game-plan-one-must-act.md`](../00-game-plan-one-must-act.md). This package is the plan for the product side of "the 1" and the first multipliers.

## Read in this order

| # | File | What it answers |
| --- | --- | --- |
| A | [`00-intent-brief.md`](00-intent-brief.md) | What we're building, why now, and the assumptions POP made for you |
| I | [`01-project-master-doc.md`](01-project-master-doc.md) | Everything in one place: 14 sections, including the PRD |
| — | [`02-registry-spec.md`](02-registry-spec.md) | **The core design:** exact contracts for Workspace, Agent, Skill (IP function), Workflow, and Ledger |
| B | [`03-jtbd.md`](03-jtbd.md) | Jobs to be done for each customer type, NPAO-tagged |
| C | [`04-kpi-tracking.md`](04-kpi-tracking.md) | North star, KPI tree, dashboards, cadence |
| D | [`05-architecture.mmd`](05-architecture.mmd) | Architecture diagram (renders on GitHub) |
| J | [`06-build-guide.md`](06-build-guide.md) | Every task, checkbox by checkbox, PreD → D4 |
| K | [`07-execution-handoff.md`](07-execution-handoff.md) | Copy-paste prompt to start a build agent, with guardrails |
| — | [`08-openai-acquisition-thesis.md`](08-openai-acquisition-thesis.md) | The plan to become an OpenAI acquisition target within 3 years, and what that realistically looks like |
| — | [`09-platform-review-and-decisions.md`](09-platform-review-and-decisions.md) | Oct 17 review: diagram, scorecard (UI, agent, BYOK, billing, MCP, CRM, dashboard, marketplace), decisions, switch-on checklist |

## The one-paragraph version

Artispreneur already has the hard parts: a working app, 12 agents, 51 skills, a run engine (ROSTR) with verification receipts, a public MCP server, and an EPK agent that just won a competition. What it doesn't have is **one clean structure** that a label, a developer, an investor, or an OpenAI diligence team can look at and understand in ten minutes. This project adds that structure as four building blocks:

1. **Workspaces** that set themselves up correctly for each customer type (artist, label, agency, developer).
2. **Agents** with one versioned manifest each.
3. **Skills as IP functions**: typed inputs and outputs, a deterministic core, tests, and a receipt. Not prompt text.
4. **A ledger** that records every run, so the document trail is clear.

Then it ships the same skills to five surfaces at once: the web app, the API, MCP, a ChatGPT App, and the OpenAI Agents SDK.

## First necessity

Merge the QA fixes on this branch and turn the Grok EPK agent back on in production (`ARTISPRENEUR_BYOK_ENABLED=true`, see `docs/byok-rollout.md`). The competition-winning agent currently returns 503 on the live site.
