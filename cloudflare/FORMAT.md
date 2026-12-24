# Agent package format (v1)

There is one agent, `cloudflare/agents/artie/`, and it has exactly this shape. Each specialist is a file in `sub-agents/` with `specialist: true`; its body and checklists are added to the prompt for the skills in `used_by_skills`. Specialists are not separate running models.
`npm run agents:validate` enforces all of it; a package that does not validate
is not compiled into the Worker.

```
agents/<slug>/
├── covenant.md                  binding contract: frontmatter (machine-checked) + prose (the system prompt)
├── sub-agents/                  <id>.md role briefs, or references to agents that report to this one
├── skills/<skill-id>/SKILL.md   playbooks
├── workflows/                   run-skill.json (executed) + optional specified-not-executed workflows
├── references/                  provenance: sources, postings, links
├── docs/                        human documentation (legacy docs live in docs/legacy/ with a banner)
├── knowledge-base/index.json    catalogue of distilled knowledge (+ any local files)
├── state-index/index.json       what state the runtime keeps for this agent
├── evals/evals.json             thresholds + live cases
└── observability/contract.json  extends the platform observability contract
```

Add a skill under `skills/<id>/SKILL.md` and list it in the covenant and in one specialist (see `agents/artie/docs/README.md`).

## covenant.md

YAML frontmatter, then markdown. `id` must equal the folder name.

| Field | Rule |
|---|---|
| `schema` | `artispreneur.covenant/v1` |
| `id`, `name`, `role`, `department`, `mission` | non-empty strings |
| `population` | `vertical` (Artie and the desk specialists), `rostr` (no-tool draft writers), `label-team` (record-label staff) |
| `reports_to` | another agent's slug, or `null` |
| `legacy_id`, `legacy_path` | where it was migrated from, or `none` for a new agent |
| `runtime.mode` | `single-pass-draft` (the only mode in v1) |
| `runtime.allowed_tools` | must be `[]` until tool files ship (AGENTS.md hard rule) |
| `runtime.max_output_chars` | integer 1–12000 |
| `runtime.model` | optional override of the platform default model |
| `approval.escalation_level` | text, e.g. `L2 - Requires artist approval to send` |
| `approval.human_review_criterion` | exactly `Artist reviews and approves the draft before using it` |
| `completion_criteria` | unique list that includes the human-review criterion. The four criteria from `lib/rostr/verification.ts` (`DRAFT_CRITERIA`) are checked in code; any other criterion stays `not_run` |
| `hard_rules` | non-empty list; the rules the agent never breaks |
| `skills`, `sub_agents` | ids that exist on disk |
| `handoffs` | `[{to, when}]` where `to` is an agent slug. Specification only: no routing between agents runs yet |

## skills/<id>/SKILL.md

Frontmatter: `schema: artispreneur.skill/v1`, `id`, `name`, `maturity`, `deliverable`, `source` (repo path it came from).

| `maturity` | Meaning | Runtime |
|---|---|---|
| `playbook` | A real step-by-step playbook | Runs |
| `needs-tools` | Real playbook, but its job needs a tool or data source that is not built (directory lookups, uploads, storage writes). Needs `blocked_by` | Refused with `501 skill_not_ready`: with no tool the model would invent results |
| `template` | Generic boilerplate. Needs `blocked_by` | Refused with `501 skill_not_ready` |

## sub-agents/<id>.md

Frontmatter: `schema: artispreneur.sub-agent/v1`, `id`, `kind`, `mission`, `inputs`, `outputs`, `constraints`, `used_by_skills` (empty = all skills), `ref` (for references).

- `kind: local`: a specialist checklist. It is folded into the system prompt of the skills it applies to. It is **not** a separate model call.
- `kind: reference`: another agent that reports to this one (`ref` is its slug). Navigation only.

## workflows/

`run-skill.json` (`execution: single-pass`) is the one workflow the runtime executes: ticket → one model call → deterministic checks → wait for human review. Every other `*.json` must say `execution: specified-not-executed`: kept as a specification (the old multi-stage pipelines, handoff maps), never presented as running.

## knowledge-base/index.json

`retrieval` must be `none` in v1: no retrieval index is deployed, so documents are catalogued, not injected into prompts. `scope: shared` points at a repo path; `scope: local` points inside `knowledge-base/`.

## state-index/index.json

Must equal `STATE_NAMESPACES` in `src/core/state-schema.ts` byte for byte (validated). One Durable Object per (agent, artist); only the runtime writes it. Retention is enforced by the runtime on every run.

## evals/evals.json

`thresholds.offline_pass_rate` must be `1`. `offline.include` must contain `platform-core` (`cloudflare/evals/platform-core.json`, 13 cases run against every agent with the real engine and a scripted model). `live` cases run against the real model with `npm run evals:live`; `facts: "@sample-facts"` is a fictional fixture that is only ever used in evals.

## observability/contract.json

`extends: platform-observability@1` (`contracts/platform-observability.v1.json`). An agent may only tighten SLOs; `extra_events` must be empty in v1. The runtime refuses to emit any event or field the platform contract does not declare, and never emits artist text, drafts, prompts or credentials.
