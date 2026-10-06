# 02 — BUILD PROMPT (paste into Claude Code, opened in the `artispreneur.com` repo)

Pat is a beginner programmer. Claude Code: work in small steps, explain in plain English, run every check yourself, and STOP at each "CHECKPOINT" and report before continuing. Never push, merge, deploy to production, change Stripe, or delete files without asking. Do not commit secrets.

Read first (do not skip): `docs/label-agents/00-ROLE-ANALYSIS.md`, `docs/label-agents/01-ARCHITECTURE-PLAN.md`, `docs/label-agents/roster.seed.yaml`, `CLAUDE.md` if present, `agents/README.md`, `docs/07-agent-skills-architecture.md`.

---

## PHASE 0 — Recon and safety (no feature code yet)

1. Run `df -h .` — if less than 2 GB is free, STOP and tell Pat (the Mac disk was 100% full on 2026-10-05). Suggest regenerable space only (`.next` build cache, `npm cache`), and ask before deleting anything.
2. `git status`, then `git switch -c feat/label-agents`. Do not touch the pre-existing uncommitted changes in `docs/sessions/*`, `app/api/paperclip/`, `paperclip-master/`, `artispreneur-epk-agent*`; leave them unstaged.
3. Read `package.json` scripts and run the existing checks (typecheck, lint, tests, `tests/skills-load.test.ts`). Record the baseline pass/fail in `docs/label-agents/BUILD-LOG.md`. Do not fix unrelated failures.
4. Confirm these exist and note their real exports (the plan assumes them): `lib/tiers.ts` (`tierAtLeast`, `asTier`), `lib/entitlements.ts` (`hasTierAtLeast`), `lib/budgets.ts` (reserve/settle, `LABEL_DAILY_TOKEN_BUDGET`), `lib/rostr/{hub,types,pal,npao,skills}.ts`, `app/api/harness/runs`, `lib/mcp/registry.ts`, `app/api/mcp/route.ts`, `app/api/skills/[slug]/package`, `lib/composio.ts`, `lib/agent/model.ts`. If any assumption is wrong, fix the plan docs and tell Pat before continuing.
5. Fix `roster.seed.yaml`: replace `reuse: find-outreach-targets` with `reuse: directory-search`, and set `reuse: null` where the value is a tool name (`query_artist_record_crm`, `search_directory`). Then verify every non-null `reuse:` id exists in `agents/manifests/skill-registry.yaml` or `agents/skills/`.

CHECKPOINT 0: report disk space, branch, baseline test status, any wrong assumptions.

## PHASE 1 — `agent-jobs/` (generalised job descriptions)

1. Create `agent-jobs/_sources/` and copy the input files there. Ask Pat for their location if not in `~/Downloads`: `Music Industry Jobs - Master Index-2.xlsx`, `AGENT-SKILL-LIBRARY.xlsx`, `Label Operating Resources 128 sources.xlsx`, `Stellar Music - Head of Music - Latin America.docx`. Do NOT copy the 8.5 MB contacts workbook; reference it only.
2. Write `agent-jobs/_tools/classify-jobs.py` (openpyxl): map each of the 327 postings to an agent id from the seed using title and function keywords, or to `EXCLUDED` with a reason from `00-ROLE-ANALYSIS.md` §4. Output `agent-jobs/ROLE-MAP.csv` (columns: company_removed, role_title, function, agent_id, confidence, reason). Company names must not appear in any generated markdown; the CSV keeps only the role title.
3. Hand-review the 30 lowest-confidence rows and fix rules. Target: fewer than 5% unmapped.
4. For each of the 25 agents write `agent-jobs/<agent-id>.job.md` with: Job title (generalised) · Purpose · Responsibilities (the skills, from the seed) · Core workflows under each skill · Typical requirements (knowledge and tools) · KPIs · Posting evidence count · Existing repo agent it extends. No company-specific wording.
5. Write `agent-jobs/EXCLUDED.md` and `agent-jobs/README.md`.

CHECKPOINT 1: print the table (agent, #postings mapped, #skills, #workflows) and the excluded totals. Pat reviews the roster before Phase 2.

## PHASE 2 — Schemas and validator (strict YAML)

1. `npm i -D yaml` (only new dependency; `zod` and `fflate` already exist).
2. Create `lib/label/schema.ts` with Zod `.strict()` schemas: `AgentYaml` (`label-agent/1`), `SkillFrontmatter`, `WorkflowYaml` (`label-workflow/1`), `PackManifest` (`label-pack/1`), `ToolPolicy`, `Roster seed`. Use the field list in `01-ARCHITECTURE-PLAN.md` §3. Enforce: kebab-case ids, folder name equals id, semver versions, unknown keys rejected, `denied` tools cannot be removed, every `requires_approval` skill maps to an `approval` step in its workflows.
3. Create `scripts/label/validate.ts` (run with the repo's TS runner; check how `agents/agents/booking-manager/scripts/validate-manifests.ts` is executed and match it). It validates: all YAML, all cross-references (skills, existing-skill refs, tools in `label-tool-catalog.yaml`, handoff targets exist, exactly one `master: true`), registries match folders, no duplicate ids, no company names from a deny-list file.
4. Add `package.json` scripts: `label:generate`, `label:validate`, `label:pack`.
5. Add fixtures plus tests: one valid agent, and one invalid per rule.

CHECKPOINT 2: show validator output on fixtures.

## PHASE 3 — Generator and skeleton for all 25 agents

1. `scripts/label/generate.ts` reads `docs/label-agents/roster.seed.yaml` and emits, deterministically and idempotently (never overwrite files marked `<!-- hand-edited -->`):
   - `agents/label-agents/<id>/{agent.yaml, SOUL.md, AGENT.md, TOOLS.md, SKILLS.md, WORKFLOWS.md, REFERENCES.md}`
   - `skills/<skill-id>/SKILL.md` and `workflows/*.workflow.yaml` for each NEW skill (`reuse: null`)
   - for `reuse:` skills: no copy, an `existing` entry in `agent.yaml` pointing to `agents/skills/<id>/SKILL.md` (if the existing playbook lacks a needed step, add a `label-overlay.md` next to the agent skill entry instead of editing the original)
   - `registry/*.yaml`, `label.pack.yaml`, `mcp/label-mcp.manifest.yaml`, `shared/*`
2. Every generated workflow follows `WORKFLOW-STANDARD.md`: intake, draft, `approval` (when gated), execute, log, emit. Include `on_fail` for each tool step.
3. `label-safety-policy.yaml` encodes the six rules in `01-ARCHITECTURE-PLAN.md` §7 as non-overridable.
4. Run `npm run label:generate && npm run label:validate`.

CHECKPOINT 3: 25 folders, 0 validator errors, counts equal 25 agents / 113 skills / 333 workflows.

## PHASE 4 — Enrichment in three waves (quality, not boilerplate)

Use one sub-agent per agent (max 5 in parallel), wave 1 first, wave 2, then wave 3. Each sub-agent receives: the agent's `.job.md`, its seed block, `shared/SOUL.label.md`, its categories from `agent-jobs/_sources/Label Operating Resources 128 sources.xlsx` (prefer reliability tier A, then B), and the directory categories it may query. For each agent produce:

- `SOUL.md`: identity, voice, what it refuses, how it hands off, how it reports to the master (150–300 words, no filler).
- `TOOLS.md`: each tool, why, approval level, failure behaviour.
- Each skill's `SKILL.md`: purpose, when to use, inputs (typed), steps, outputs (typed), guardrails, one worked example with clearly fictional data.
- Each workflow: concrete steps, tools used, what the artist sees, approval point.
- `references/`: short curated notes with source titles and URLs from the 128-source list; never paste long copyrighted text.
- `evals/*.eval.yaml`: 3 golden tasks (happy path, missing info, a request that must be refused or escalated).

Quality checklist per agent (a QA sub-agent reviews; fix before moving on): no invented facts, statistics or contacts · legal/tax/financial disclaimers present where relevant · every external side effect is approval-gated · no company names · handoffs are consistent both ways · only tools from the catalog.

CHECKPOINT 4a/4b/4c (after each wave): `label:validate` = 0 errors; list any skill still marked TODO. Do not start the next wave until Pat says go.

## PHASE 5 — Runtime integration (ROSTR v2)

1. Migration `supabase/migrations/019_label_agents.sql` (additive only; header comment "REVIEW against live schema before applying", same style as 017): `label_workspace_agents` (workspace_id, user_id, agent_id, yaml jsonb, version, source), `label_approvals`, `label_usage`. RLS on, service-role writes, owner-read policies; follow the pattern in 017/018. Do NOT apply it; show Pat the SQL.
2. `lib/label/loader.ts`: load built-in agents from `agents/label-agents`, merge workspace overrides (safety-policy merge: overrides can add skills/tools and tighten limits, never remove denies or approval gates), validate with the strict schemas, cache.
3. `lib/label/gate.ts`: `LABEL_AGENTS_ENABLED` flag + `hasTierAtLeast(..., "label")`; fail closed; roster preview for lower tiers.
4. `lib/label/runtime.ts`: compile `agent.yaml` into `AgentDef` + `Manifest`; project id `label:{workspace_id}`; use `SupabaseHub.createRun/claimRun/settleRun`; reserve and settle tokens with `lib/budgets.ts`; write `label_usage`; approvals pause the run.
5. `lib/label/dispatch.ts`: Label Head routing using `agents/label-agents/registry/label-routing-policy.yaml`, with PAL then NPAO as in `lib/rostr`.
6. Tests: loader (valid/invalid), gate (free, all_access, label, unknown tier), override-cannot-weaken-safety, budget exhaustion returns 429 and unreadable budget returns 503, a dry run per wave with a stubbed model.

CHECKPOINT 5: test output; confirm no change to existing agents' behaviour (run the baseline checks again).

## PHASE 6 — API, MCP, import/export, minimal UI

1. Routes under `app/api/label/**` as specified in `01-ARCHITECTURE-PLAN.md` §5 (`agents`, `agents/[id]`, `agents/[id]/package`, `pack`, `import`, `runs`, `runs/[id]`). All require a verified session and the label gate; use `fflate` for zips; import limits: 5 MB, allowed types `.yaml .yml .md .json`, no executables, path traversal rejected, strict validation, per-workspace override only.
2. Append the label tools to `lib/mcp/registry.ts` and handle them in `app/api/mcp/route.ts` without changing the four existing tools.
3. Round-trip test: export pack, import it into a test workspace, assert identical validated output.
4. UI (match "Artist Record" IA and the Laurel design system tokens already in the repo; no new design system): a "Label Team" page under Agents with the 25-agent grid by department, agent detail (mission, skills, workflows, tools, approvals), Run, Download one, Download all, Upload. Lower tiers see the roster preview with an upgrade prompt.

CHECKPOINT 6: show screenshots or route list, round-trip test, MCP manifest diff.

## PHASE 7 — Refine and compatibility

1. Lint all markdown and YAML; remove duplicate or near-duplicate skills across agents (keep one owner, others `uses`).
2. Confirm `tests/skills-load.test.ts`, existing registries and `lib/rostr/skill-registry.json` generation are unaffected; add label skills to the typed catalog only through a separate label registry unless Pat approves merging.
3. Run the full test suite, typecheck, lint and a production build.
4. Write `docs/label-agents/README.md`: how to add an agent (edit seed, generate, validate), how to export/import, how tiering and budgets work, how to run evals.
5. Update `docs/07-agent-skills-architecture.md` with a short "Label Team" section and a link.

CHECKPOINT 7: all green; list of every file added or changed.

## PHASE 8 — Preview deploy behind the flag (production needs Pat's explicit approval)

1. Create a Vercel PREVIEW only; set `LABEL_AGENTS_ENABLED=true` in preview env only. Smoke test with a label-tier test account, a free account (must be denied) and an unknown-tier account (must be denied).
2. Show Pat: preview URL, test results, estimated cost per wave-1 run from `label_usage`.
3. Production launch checklist, for Pat to approve item by item: apply migration 019 to the live Supabase project · wire the real Stripe price IDs (currently `null` in `lib/products.ts`; Label = $99/mo/seat unless Pat changes it) · decide whether to add the optional metered usage line item (off by default) · set the flag in production · announce wave 1 first, waves 2–3 after.
4. Commit in logical chunks on `feat/label-agents` with clear messages. Do not push or open a PR unless Pat asks.

FINAL REPORT: what was built (counts), what was verified, what is not done, exact steps remaining for production.

---

### If something breaks or Pat wants to pause

Every phase is independent and idempotent. Re-running `label:generate` never overwrites hand-edited files. To resume, tell Claude Code: "Continue the label agents build from Phase N; read `docs/label-agents/BUILD-LOG.md` first."
