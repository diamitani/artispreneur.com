# Registry Spec: Workspace · Agent · Skill · Workflow · Ledger

This is the design at the heart of Artispreneur OS. It defines five contracts. Everything else (UI, pricing, ChatGPT App, MCP) is a view on top of them.

**The rule behind all five:** *one source of truth, versioned, in the repo, compiled at build time, mirrored to the database, and checked by tests.* If a fact about an agent or skill lives in two places, one of them is wrong.

---

## 0. Why this is needed (the audit, Oct 17 2026)

| Thing | Where it's declared today | Count |
| --- | --- | --- |
| Agents | `AGENTS_MASTER.md` | "12 + 6 desks + 54 skills" |
| Agents | `AGENTS_INVENTORY.csv` | 32 rows |
| Agents | `agents/agents/*/AGENT.md` | 12 folders |
| Agents | `agents/manifests/agent-registry.yaml` | 12 |
| Agents | Rostr v2 `agents/<slug>/manifest.json` | **3** (artist-bio, social-content, video-treatment) |
| Skills | `agents/skills/*`, `skill-registry.yaml`, `lib/rostr/skill-registry.json` | 51 |
| Workflows | `lib/rostr/workflows/agent-workflow.ts` | 1 generic loop; no named, registered workflows |
| Run trail | `rostr_runs`, `rostr_run_steps`, `rostr_usage_ledger`, `agent_actions`, `desk_items` | 5 tables, no single per-workspace trail |

Target: **one manifest per agent, one contract per skill, one spec per workflow, one ledger per workspace.** `scripts/build-agents.ts` already compiles Rostr v2 manifests and fails the build on a bad one. This spec extends that compiler to the other four contracts.

---

## 1. Workspace Blueprint (`registry/workspaces/<type>.blueprint.json`)

A workspace is a tenant: the container a customer works in. A **blueprint** is the recipe that provisions it. Provisioning is a deterministic function (`provisionWorkspace(blueprint, owner)`) that writes rows and a `workspace.provisioned` ledger entry with a receipt. Run it twice and you get the same result (idempotent).

```jsonc
{
  "contract": "artispreneur.workspace/v1",
  "type": "label",                       // artist | label | agency | developer
  "version": "1.0.0",
  "display_name": "Label HQ",
  "seats": { "included": 1, "max": 50, "price_per_seat_usd_month": 99 },
  "roles": ["owner", "admin", "a&r", "member", "artist_guest"],
  "agents": [                              // seated agents, by registry id@major
    "artie@2", "label-head@1", "ar-development-manager@1", "release-campaign-manager@1",
    "business-affairs-contracts@1", "royalty-finance-accountant@1"
  ],                                       // label roles from docs/label-agents/roster.seed.yaml
  "skill_packs": ["core", "label"],        // packs resolve to skill ids in registry/packs/*.json
  "connectors": { "required": [], "optional": ["spotify-for-artists", "distrokid", "google-drive", "gmail"] },
  "data_scopes": ["roster", "catalog", "contracts", "contacts", "ledger"],
  "budgets": { "ai_usd_month": 40, "hard_stop": true },
  "starter_workflows": ["roster-import@1"],
  "approvals": { "external_send": "admin", "contract_finalize": "owner" }
}
```

| Type | Who | Seated agents | Packs | Starter workflow |
| --- | --- | --- | --- | --- |
| **artist** | Independent artist (B2C) | artie, epk-builder, distribution-manager, brand-strategist, booking-manager | core, artist | `first-win@1` (intake → EPK → weekly win plan) |
| **label** | Indie label / management (B2B, $99/seat) | artie + 5 of the 15 roles in `docs/label-agents/roster.seed.yaml` (label-head, ar-development-manager, release-campaign-manager, business-affairs-contracts, royalty-finance-accountant); the other 10 can be installed | core, label | `roster-import@1` |
| **agency** | Booking agency / PR firm | artie, booking-manager, pr-manager, outreach-manager | core, agency | `tour-routing@1` |
| **developer** | Plugin/MCP builder, ChatGPT app dev | none (they bring their own) | sdk | `publish-first-skill@1` |

Database (new, migration `028_workspaces.sql`):
- `workspaces(id, type, blueprint_version, name, owner_user_id, plan, created_at)`
- `workspace_members(workspace_id, user_id, role, invited_by, created_at)`, with RLS: a member sees only workspaces they belong to
- `workspace_installs(workspace_id, kind['agent'|'skill'|'workflow'], ref, version, installed_at)`
- The existing per-user tables (`desks`, `catalog_tracks`, `artist_contracts`, ...) gain a nullable `workspace_id`, backfilled to the user's personal **artist** workspace. Nothing breaks for current users.

---

## 2. Agent Manifest v2 (`agents/<slug>/manifest.json`, extends the existing Rostr v2 format)

An agent is a **role**, not a prompt. It owns skills, has a tool allowlist, and has an escalation policy.

```jsonc
{
  "contract": "artispreneur.agent/v2",
  "id": "epk-builder",
  "version": "2.1.0",
  "name": "EPK Builder",
  "role": "Press kit specialist",
  "mission": "Ship booking-ready EPKs with zero invented facts.",
  "reports_to": "artie",
  "workspace_types": ["artist", "label", "agency"],
  "skills": ["epk-build@3", "create-an-artist-bio@2"],
  "tools": { "allow": ["create_document", "catalog_lookup"], "deny": ["send_email", "payments"] },
  "escalation": "require-approval",          // require-approval | human-in-loop | autonomous
  "models": {                                // resolved at run time through the AI Gateway / BYOK
    "default": "writer.balanced",
    "fallbacks": ["writer.fast"],
    "byok_allowed": ["xai", "openai", "anthropic"]
  },
  "passport_scopes": ["read:tenant", "execute:safe_tools"],
  "instructions": "instructions.md",
  "evals": { "suite": "tests/agents/epk-builder.eval.ts", "min_pass_rate": 0.95 },
  "kpis": ["verified_deliverables", "approval_rate", "cost_per_run_usd"]
}
```

Rules:
- Model **classes** (`writer.balanced`), never hardcoded model names. The class-to-model map lives in one file (`lib/ai/model-classes.ts`), so switching OpenAI, Grok or Anthropic is a one-line change.
- `AGENTS_MASTER.md` and `AGENTS_INVENTORY.csv` become **generated** from these manifests (`npm run registry:docs`). Never hand-edit them again.

---

## 3. Skill Contract v1: skills as IP functions (`agents/skills/<id>/skill.contract.json`)

A skill isn't a block of prompt text. It's a **function** with a typed contract. AI does only the parts that need language; the rest is code you own, can test, and can defend as IP. The EPK skill already works this way (`lib/epk/epk-builder-engine.ts`: a phase gate, readiness scoring and a QA report that are deterministic, plus a constrained bio writer, with 148 tests). This contract makes it the standard.

```jsonc
{
  "contract": "artispreneur.skill/v1",
  "id": "epk-build",
  "version": "3.0.0",
  "title": "EPK Build",
  "owner_agent": "epk-builder",
  "ip": {
    "owner": "Artispreneur Inc.",
    "license": "proprietary",              // proprietary | rev-share | open
    "author": "artispreneur",              // or a developer workspace id for 3rd-party skills
    "rev_share_bps": 0                     // 3rd-party developer share in basis points
  },
  "io": {
    "input_schema": "schemas/skills/epk-build.input.json",
    "output_schema": "schemas/skills/epk-build.output.json"
  },
  "core": {                                // the deterministic part: code, not prompts
    "module": "lib/epk/epk-builder-engine.ts",
    "steps": ["normalizeEpkInputs", "missingRequiredFields", "scoreReadiness", "buildQaReport", "render"]
  },
  "llm": {                                 // the language part: narrow and rule-bound
    "steps": ["bio.short", "bio.medium", "bio.long"],
    "model_class": "writer.balanced",
    "rules": ["ART-27: no invented reception, stats, quotes or press"]
  },
  "gates": [
    { "id": "phase-gate", "when": "before_llm", "rule": "artistName, genreMain and a real booking email are present", "on_fail": "ask_user" }
  ],
  "approval": "none",                      // none | before_external_effect | always
  "verification": {
    "criteria": ["output matches schema", "no [CONFIRM:] placeholders left unflagged", "every press quote has an outlet"],
    "evidence": ["schema", "test", "source_readback"]
  },
  "evals": { "suite": "tests/epk/epk-builder.test.ts", "golden_cases": "tests/epk/golden/", "min_pass_rate": 0.95 },
  "surfaces": ["web", "api", "mcp", "chatgpt_app", "agents_sdk"],
  "metering": { "unit": "run", "included_in": ["all_access", "label"], "overage_usd": 0.5 },
  "data": { "reads": ["artist_profile", "catalog_tracks"], "writes": ["epk_packages"], "pii": ["email"] }
}
```

### What makes a skill "IP" and not "generic text"

| Generic skill (today, most of the 51) | IP function (target) |
| --- | --- |
| A SKILL.md with instructions | `skill.contract.json` plus code in `lib/` |
| Output is whatever the model writes | Output is validated against a JSON schema |
| "Done" is the model saying so | "Done" is a verification receipt with evidence (`lib/rostr/verification.ts`) |
| No tests | A golden-case eval suite with a pass-rate floor |
| Works in one place | Runs identically on 5 surfaces from one contract |
| Hard to price | Metered per run, priced per tier, rev-share ready |
| Hard to defend in diligence | Versioned code, tests, and a usage history: assets a buyer can value |

### The 10 flagship IP skills (converted first, in this order)

| # | Skill | Deterministic core (the IP) | AI part |
| --- | --- | --- | --- |
| 1 | `epk-build` | phase gate, readiness score, QA report, renderer (**exists**) | bios |
| 2 | `create-split-sheet-agreement` | split math: must total 100%, writer/publisher shares, PRO fields (`split_sheet_calculator` exists) | plain-English summary |
| 3 | `distribution-readiness` | 6-point release checklist (exists as an MCP tool `check_release_readiness`) | next-step advice |
| 4 | `release-plan` | date math: DSP pitch ≥7 days before release, 4Ds schedule from the release date | campaign copy |
| 5 | `royalty-readiness` | PRO/SoundExchange/MLC registration matrix by role and territory | explanations |
| 6 | `budget-planning` | budget model: recoupment, per-stream break-even | narrative |
| 7 | `directory-search` | scored matching over 41,810 verified contacts (exists) | pitch angle |
| 8 | `booking-outreach` | venue-fit scoring (capacity × draw × genre × routing) | email drafts (approval gate) |
| 9 | `catalog-import` | ISRC/UPC validation, DDEX field mapping (Catana exists) | none |
| 10 | `weekly-win-plan` | NPAO ranking (`lib/rostr/npao.ts`), Single Next Win rule | phrasing |

---

## 4. Workflow Spec (`registry/workflows/<id>.workflow.json`)

A workflow is a named, versioned chain of skills with gates. It replaces "the agent figured it out" with "here is the exact route", which is what makes the trail readable.

```jsonc
{
  "contract": "artispreneur.workflow/v1",
  "id": "roster-import",
  "version": "1.0.0",
  "workspace_types": ["label"],
  "trigger": { "kind": "manual" },          // manual | schedule | event (e.g. catalog.track.ingested)
  "inputs_schema": "schemas/workflows/roster-import.input.json",
  "steps": [
    { "id": "import",    "skill": "catalog-import@1",         "for_each": "$.artists" },
    { "id": "ready",     "skill": "distribution-readiness@1", "for_each": "$.import.tracks" },
    { "id": "epk",       "skill": "epk-build@3",              "for_each": "$.artists", "approval": "admin" },
    { "id": "plan",      "skill": "weekly-win-plan@2",        "inputs": { "findings": "$.ready" } }
  ],
  "completion_criteria": ["every artist has an EPK draft or a recorded gate failure", "a weekly win plan exists"],
  "budget_usd": 5,
  "on_failure": "continue_and_record"       // stop | continue_and_record
}
```

First 6 registered workflows: `first-win`, `release-launch`, `roster-import`, `tour-routing`, `split-and-register`, `publish-first-skill`.

The runner is the existing ROSTR hub. A workflow is compiled into one `Manifest` per step, so every step gets the existing guards (denied tools, max steps, escalation).

---

## 5. Workspace Ledger (`workspace_ledger`): the document trail

One append-only table. Every meaningful event writes one row. Rows are hash-chained (`prev_hash`) so nobody can quietly edit history, including us. That's what makes the trail trustworthy to a label's lawyer or an acquirer's diligence team.

```sql
create table if not exists public.workspace_ledger (
  id            bigint generated always as identity primary key,
  workspace_id  uuid not null references public.workspaces(id) on delete cascade,
  at            timestamptz not null default now(),
  event         text not null check (event in (
                  'workspace.provisioned','member.added','install.added',
                  'workflow.started','skill.invoked','gate.blocked','approval.requested',
                  'approval.granted','approval.denied','artifact.created',
                  'verification.receipt','cost.recorded','workflow.finished','export.created')),
  actor         text not null,              -- 'user:<uuid>' | 'agent:<id>@<version>' | 'system'
  run_id        uuid references public.rostr_runs(id) on delete set null,
  ref           text,                       -- 'skill:epk-build@3.0.0' | 'workflow:roster-import@1.0.0'
  input_hash    text,                       -- sha256 of canonical inputs (never the inputs themselves)
  artifact_id   text,                       -- desk_items / epk_packages / artist_contracts id
  receipt       jsonb,                      -- VerificationReceipt from lib/rostr/verification.ts
  cost_usd      numeric(10,4),
  prev_hash     text not null,
  hash          text not null unique         -- sha256(prev_hash || canonical row)
);
-- RLS: members can SELECT their workspace's rows. Nobody can UPDATE or DELETE.
-- Inserts only through a security-definer function that computes the hash.
```

Reuse, don't duplicate: `rostr_runs` stays the run record, and `rostr_usage_ledger` stays the billing meter. The ledger **points** at them.

**Export:** `GET /api/workspaces/:id/trail?format=pdf|json|csv` produces "the Document Trail": a readable timeline per workflow, with receipts and the chain checked end to end.

---

## 6. One contract, five surfaces

```
skill.contract.json ──► lib/registry (compiled at build)
                          ├─► Web app      /app/...           (UI forms generated from input_schema)
                          ├─► REST API     /api/v1/skills/:id/run
                          ├─► MCP          /mcp  tools/list → one tool per skill with surfaces ∋ "mcp"
                          ├─► ChatGPT App  Apps SDK over the same MCP server + UI widgets
                          └─► Agents SDK   npm package `@artispreneur/skills` exporting function tools
```

Every surface calls the same `runSkill(contract, input, workspace)`, so ledger, metering, gates and verification apply everywhere. A developer workspace can publish its own skill under the same contract, with `ip.license: "rev-share"`. That's the plugin and marketplace channel.
