# 01 — Label Team Architecture Plan (ROSTR v2, behind the Label tier)

**Status:** DRAFT for review · 2026-10-05 · repo: `artispreneur.com` (branch to create: `feat/label-agents`)

## 0. One-paragraph summary

Every Label-tier artist gets a full label team: 25 role-based agents (1 master + 24 specialists), 113 skills and 333 core workflows, generated from a single `roster.seed.yaml`. Agents are plain files (strict YAML + Markdown) that load into the ROSTR v2 runtime already in the repo (`lib/rostr`, `SupabaseHub`, `Manifest`), are reachable through the existing MCP gateway (`lib/mcp/registry.ts`, `/api/mcp`), can be uploaded and downloaded as one zip, and are gated by `profiles.tier >= "label"` with the existing token budgets. Nothing is deployed to production until you approve.

## 1. What already exists in the repo (reuse, do not rebuild)

| Capability | Existing file | How the Label Team uses it |
|---|---|---|
| Tier model, `label` tier $99/mo/seat | `lib/tiers.ts`, `lib/products.ts`, `lib/stripe-tiers.ts` | Gate: `hasTierAtLeast(sb, userId, "label")`, fail closed |
| Token budgets (label = 1,000,000/day) | `lib/budgets.ts`, `lib/cost.ts`, migrations 005, 006 | Reserve and settle per agent run; 429 / 503 behaviour unchanged |
| ROSTR runtime: Manifest, Hub, runs, steps, entitlements | `lib/rostr/*`, migrations 017, 018, `/api/harness/runs` | Each agent run = one `RunRecord`; project id `label:{workspace_id}` |
| Agent + skill registries | `agents/manifests/*.yaml`, `agents/skills/*`, `lib/rostr/skill-registry.json` | 51 of 113 label skills point at existing skills by id (`reuse:`) |
| 12 existing agents with AGENT.md, soul.md, manifests | `agents/agents/*` | Label agents extend them; no duplicate logic |
| MCP gateway (4 tools) | `lib/mcp/registry.ts`, `app/api/mcp/route.ts` | Add label tools to the same manifest |
| Skill package export (Claude Code plugin format) | `app/api/skills/[slug]/package`, `export-all` | Mirror for agents |
| Workspace + Artist Record CRM | migration 014, `lib/artist-context.ts`, `lib/record.ts` | Shared memory for every label agent |
| Directory (41k+ contacts) | `lib/directory.ts`, `search_directory` tool | Radio, venues, playlists, press agents query it, never ingest it |
| Composio gateway for per-user OAuth | `lib/composio.ts` | Gmail, Calendar, Drive, Sheets, HubSpot, Shopify, Ads, etc. |

## 2. Folder layout (what the build creates)

```
agent-jobs/                         # "agent jobs" — generalised job descriptions (source of truth for WHY)
  README.md
  ROLE-MAP.csv                      # every one of the 327 postings -> agent id (or EXCLUDED + reason)
  EXCLUDED.md
  <agent-id>.job.md                 # 25 files: generalised JD -> skills -> core workflows
  _sources/                         # the 4 small input files (jobs index, skills library, resources, Stellar docx)
  _tools/classify-jobs.py

agents/label-agents/                # "master label agents" folder
  README.md
  label.pack.yaml                   # pack manifest: version, agent list, checksums, min runtime
  schemas/                          # strict JSON/Zod schemas: agent, skill, workflow, pack, tool-policy
  shared/
    SOUL.label.md                   # master soul: values, tone, safety, approval rules
    WORKFLOW-STANDARD.md            # intake -> draft -> approval -> execute -> log -> report
    GLOSSARY.md
  registry/
    label-agent-registry.yaml
    label-skill-registry.yaml
    label-routing-policy.yaml
    label-safety-policy.yaml
    label-tool-catalog.yaml
  mcp/label-mcp.manifest.yaml
  <agent-id>/                       # 25 separate folders
    agent.yaml                      # STRICT runtime manifest (see §3)
    SOUL.md                         # who the agent is, voice, boundaries
    AGENT.md                        # job, scope in/out, reports-to, handoffs
    TOOLS.md                        # allowed / approval-required / denied tools, why
    SKILLS.md                       # skill index with one-line purpose
    WORKFLOWS.md                    # human-readable core workflow catalogue
    REFERENCES.md                   # which of the 128 sources / directory categories apply
    skills/<skill-id>/
      SKILL.md                      # YAML frontmatter + playbook (new skills only)
      workflows/<workflow-id>.workflow.yaml
    evals/*.eval.yaml               # 3 golden tasks per agent
```

New runtime code (TypeScript, Next.js 15 / strict TS): `lib/label/{schema,loader,runtime,registry,pack,gate,usage}.ts`, `app/api/label/**`, `scripts/label/{generate,validate,pack}.ts`, migration `019_label_agents.sql`.

## 3. Strict YAML contract

All YAML is validated with Zod `.strict()` (already a dependency: `zod ^4.6.5`) plus the `yaml` parser (new dev dependency). Unknown keys fail. Missing required keys fail. Any file that fails never loads (fail closed).

`agent.yaml` (schema id `label-agent/1`):

```yaml
schema: label-agent/1
id: publicist-comms                 # kebab-case, equals folder name
name: Publicist & Communications Manager
version: 1.0.0
dept: marketing                     # command|creative|marketing|operations|business|finance|commerce|live|data
wave: 1
master: false
reports_to: label-head
mission: "..."
autonomy: approve_to_send           # draft_only | approve_to_send | auto_within_caps
entitlement: { tier: label }
model: { class: standard, fallback: fast }   # classes resolved by lib/agent/model.ts, never hard-coded model ids
soul: SOUL.md
skills:
  - { id: press-campaign, source: label, path: skills/press-campaign/SKILL.md, requires_approval: true }
  - { id: create-an-epk, source: existing, ref: agents/skills/create-an-epk/SKILL.md, requires_approval: false }
tools:
  allowed: [search_directory, gmail, label_record_write]
  approval_required: [gmail.send, create_contract_document]
  denied: [shell, filesystem_write_outside_workspace, payments_move_money]
memory: { scope: project, namespaces: [artist_record, press_log] }
limits: { max_steps: 12, max_tokens_per_run: 40000 }
completion_criteria: ["Produces a checkable result", "Marks unknowns", "Never claims external work was done"]
escalation: require-approval        # maps to ROSTR Manifest.escalationPolicy
handoffs: { accepts_from: [label-head, release-campaign-manager], hands_to: [label-head] }
directory_categories: [Music Blogs, Magazines, Newspapers, Podcasts, Press, Reviewers]
references: [references/press-outreach.md]
```

Skill frontmatter is a superset of the existing format (`name, display_name, version, category, requires_approval`) so current loaders keep working; new keys: `agent, inputs, outputs, tools, workflows, guardrails, output_schema`.

Workflow file (`*.workflow.yaml`, schema `label-workflow/1`): ordered `steps`, each `{id, type: llm|tool|approval|branch|emit, uses, inputs, outputs, on_fail}`; every workflow must end with an `emit` that matches `agents/schemas/agent-output.schema.json` (summary + one `next_action`).

## 4. Runtime mapping (ROSTR v2)

| Label concept | ROSTR / repo concept |
|---|---|
| `agent.yaml` | compiled to `AgentDef` + per-run `Manifest` (`allowedTools`, `deniedTools`, `maxSteps`, `completionCriteria`, `escalationPolicy`, `memoryScope`) |
| Skill + workflow | `Manifest.skillName` + `skillText`; workflow steps become ROSTR `RunStep`s |
| Label Head dispatch | PAL (intent) then NPAO (priority/phase) then handoff to specialist, results assembled by master |
| Workspace | `workspace_id` namespace; project id `label:{workspace_id}`; files under `/workspaces/{id}/label/` |
| Approvals | `escalation: require-approval`; pending item stored in `label_approvals`; run stays `pending` until the artist approves |
| Usage | per run tokens in existing cost columns plus `label_usage` row (agent, skill, tokens, est. cost) |

## 5. MCP and easy upload / download

New MCP tools appended to `ARTISPRENEUR_MCP_TOOLS` (all require label tier, same auth as `/api/mcp`):
`label_list_agents`, `label_get_agent`, `label_run_agent`, `label_run_workflow`, `label_list_skills`, `label_export_pack`, `label_import_pack`, `label_record_read`, `label_record_write`, `label_approval_request`, `label_usage_report`, `label_files_get`, `label_files_put`.

HTTP endpoints:
- `GET /api/label/agents` list · `GET /api/label/agents/[id]` detail
- `GET /api/label/agents/[id]/package` zip of one agent (agent.yaml, md files, skills; also emits a Claude Code plugin manifest like `/api/skills/[slug]/package`)
- `GET /api/label/pack` zip of the whole team (`.labelpack.zip`, built with `fflate`)
- `POST /api/label/import` upload a pack or single agent: validated by the same strict schemas; stored as a per-workspace override in `label_workspace_agents`; cannot weaken `label-safety-policy.yaml` (denied tools, approval gates and disclaimers are non-overridable).
- `POST /api/label/runs` start a run; `GET /api/label/runs/[id]` status and steps (thin wrapper over `/api/harness/runs`).

## 6. Tier gate, pricing, API fees

- Gate: `LABEL_AGENTS_ENABLED=true` AND `tierAtLeast(profile.tier, "label")`. Free and All-Access users get the roster preview (names, mission, skill list) and an upgrade prompt, never a run.
- Price: reuse the existing Label tier ($99/mo/seat, "$100/month" in your words). No new SKU unless you decide otherwise.
- API fees: usage is already metered per run. Phase 8 (optional, off by default) adds a monthly usage statement and a Stripe metered line item; until then the existing daily budget caps protect your spend.
- Fail closed everywhere: unknown tier, unreadable budget table, invalid YAML, missing entitlement all deny.

## 7. Safety rules baked into every agent (non-overridable)

1. No invented facts, streams, quotes or contacts; unknowns are marked unknown.
2. No SSN/ITIN/bank numbers collected, stored or echoed.
3. Legal, tax and financial outputs carry "not legal / tax / financial advice; review with a licensed professional" and recommend professional sign-off before signing or filing.
4. External sends (email, DMs, ads spend, submissions, filings) are drafts until the artist approves (31 skills are hard-gated).
5. Contact data only through the directory tool; no bulk export beyond the user's entitlement.
6. Cannot move money, sign documents, or post publicly without explicit approval.

## 8. Build phases (detail in `02-BUILD-PROMPT.md`)

| Phase | Output | Gate |
|---|---|---|
| 0 | Recon, disk check, branch, baseline tests | Stop if disk <2 GB free |
| 1 | `agent-jobs/` (ROLE-MAP, EXCLUDED, 25 `.job.md`) | Pat reviews roster counts |
| 2 | Schemas + validator (strict YAML) | Validator passes on fixtures |
| 3 | Generator emits 25 agent folders, registries, MCP manifest | `validate` = 0 errors |
| 4 | Enrichment waves 1, 2, 3 (SOUL, TOOLS, skills, workflows, refs, evals) | Quality checklist per agent |
| 5 | Runtime: loader, gate, run adapter, usage, migration 019 | Unit tests + a dry run per wave |
| 6 | API + MCP + import/export + minimal UI (Team page under the Agents tab) | Round-trip export/import test |
| 7 | Refine: lint, de-dup, compat check against existing registries and tests | All repo tests green |
| 8 | Preview deploy behind flag (optional metered billing) | Pat approves before production |

## 9. Risks and mitigations

| Risk | Mitigation |
|---|---|
| Scope is large (113 skills) | Generator plus waves; wave 1 (9 agents) is shippable alone |
| Duplicating existing agents | `replaces_existing` map; skills reuse by id; registry lint rejects duplicate ids |
| Hallucinated industry facts | References limited to the 128 vetted sources (tier A/B preferred); evals include "unknown stays unknown" cases |
| Runaway API spend | Existing reserve/settle budgets, per-run `max_tokens_per_run`, label daily cap, usage report |
| Importing malicious packs | Strict schema, safety-policy merge (cannot remove denies), size/type limits, no executable files |
| Local disk full (found during this session) | Phase 0 stops until at least 2 GB is free |
