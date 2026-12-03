# Part 04 — Agent setup, skills and MCP (audit 2026-12-02)

Status: COMPLETE (census written first, then sections 2-7).
Method: static read of the repo at HEAD 9d6e51a plus three read-only GETs against production
(`/api/health`, `/api/mcp`, Worker `/healthz`). `node_modules` is installed but `tsx` is not on PATH
in this sandbox, so **no test or build was run** (UNVERIFIED = not executed). Drift checks were done with
small node scripts that compare source files to generated files byte for byte.

## 1. Agent census (counts verified by script)

| Population | Count | Where | How verified |
|---|---|---|---|
| Rostr no-tool review agents (`agents/<slug>/manifest.json`) | **3** | `agents/artist-bio`, `agents/social-content`, `agents/video-treatment` | `ls agents/*/manifest.json`; compiled into `lib/rostr/agents.generated.ts` (3 entries) |
| Legacy "vertical" Artist Team agents | **12** | `agents/agents/*` (artist-success-orchestrator, booking-manager, brand-strategist, career-strategist, content-producer, contracts-agent, distribution-manager, epk-builder, finance-manager, legal-business-setup-agent, outreach-manager, pr-manager) | `ls agents/agents` |
| Label-team roles (root) | **42** | `agents/label-team/<role>/` (+ `roster.json`, `README.md`, `EXCLUDED.md`) | 45 entries minus 3 files |
| Desk souls (`agents/team/*.soul.md`) | **7** desks: main, business, press, release, booking, content, outreach | `lib/desks/config.ts` `DESK_KINDS`; souls compiled to `lib/desks/souls.generated.ts` | all 7 souls byte-identical to generated (script) |
| Cloudflare covenant agents | **58** = 42 label-team + 3 rostr + 13 vertical | `cloudflare/agents/<slug>/covenant.md` | script over covenant `population:` field; `/healthz` on prod reports `"agents":58` |
| Cloudflare skills | **337** (323 `playbook`, 14 `needs-tools`) | `cloudflare/agents/*/skills/*/SKILL.md` | script over `maturity:` field |
| Rostr skill registry | **57** (33 `shop`, 24 `internal`) | `lib/rostr/skill-registry.json` | node script; all 57 have `sourcePresent` and `schemaPresent` true and the files exist |
| Skill source folders | 58 | `agents/skills/*` (57 registry entries + `README.md`) | `ls agents/skills` |
| Registry skills that can actually execute through the harness | **3** of 57 | create-an-artist-bio, generate-social-media-content, write-music-video-treatment | `TEXT_WORKER_SKILLS` in `lib/rostr/agents.ts:10`; asserted in `tests/harness/agents.test.ts` |
| Marketplace (customer-facing) skills | **48** (47 free at $0, **1 paid**: EPK Builder $19.99) | `lib/skills/catalog.ts`, `lib/products.ts` | tsx script: `PRODUCTS.filter(isMarketplaceSkillProduct)` = 48; `isFreeSkillProduct` = 47 |
| Public MCP skills / Claude plugin skills | **48** public skills + 7 desks = 55 skill folders in the bundle; 56 plugin dirs | `lib/mcp/public.ts` `PUBLIC_SKILL_SLUGS`, `claude-plugins/plugins/*` | `tests/claude-plugins.test.ts:25` asserts 48, 1+48+7 specs |
| Public MCP tools | **27** live (12 public no-auth, 2 render widgets, 13 OAuth account tools of which 5 write) | `lib/mcp/unified.ts`, `app/mcp/route.ts` | live `tools/list` POST against prod |
| Chat (Ask Artie) tools | ~27 named tools plus research/memory/user-MCP sets | `app/api/chat/route.ts:800-870` | read |

Doc inconsistencies in counts: `AGENTS.md` says "all 57 agents" for `cloudflare/`; `cloudflare/README.md` and
`AGENT_INDEX.md` say 58 and its own "where they came from" table sums to 57 (12+3+42). The 58th is
`hubspot-marketing-manager` (new, `legacy_id: none`, owner-facing, 4 of 7 skills `needs-tools`).
`apps/data-api/README.md` says "54 agents" and "394 skills" (Agent Studio) — a third count (UNVERIFIED, not rebuilt).

### Agent / desk table

Tools allowed: every agent in the covenant format has `allowed_tools: []` (script over all 58). The three Rostr
manifests have `allowedTools: []`. The in-app chat agent ("Ask Artie") is a different thing: one agent with a large
tool set (section 3).

| Agent / desk | Role | Skills | Tools allowed | Model routing | Runs where | Deployed to prod? |
|---|---|---|---|---|---|---|
| Ask Artie (one chat agent; desk souls layer on top) | Manager + 6 specialist desks (Business, Press, Release, Booking, Content, Outreach) | skill index from `lib/skills/catalog`, gated by entitlement | ~25 tools (section 3) | BYOK, free pool, or Vercel AI Gateway (`app/api/chat/route.ts`) | Vercel app | YES: `/api/health` on prod is `ok:true` with `aiGateway:true, freePool:true, byok:true` |
| artist-bio, social-content, video-treatment | no-tool review-draft writers | 1 skill each | none | `openai/gpt-4o-mini` via gateway (`lib/rostr/text-worker.ts:16`), or BYOK key; or the CF Worker when flag on | Vercel app `/api/harness/runs/[runId]/execute`; optionally CF Worker | Harness flag ON in prod (`checks.harness:true`). Worker routing ON (`checks.cfAgentsWorker:true`); which agents are routed (`CF_AGENTS_WORKER_AGENTS`) is UNVERIFIED (default is `artist-bio` only) |
| 12 vertical agents (`agents/agents/*`) | legacy Artist Team specs | registry `owner` field | none executable in the app | n/a | Specs only in the Next app; also compiled into `cloudflare/agents` and `apps/data-api` Agent Studio | Next app: not executable. CF: deployed (all 58) |
| 42 label-team agents | label staff specs | `SKILLS.md` sections | none | n/a | `cloudflare/agents` (deployed, single-pass draft) and `apps/data-api` Studio | CF Worker deployed; app only routes the 3 rostr agents to it (`ROSTR_SKILL_TO_WORKER_AGENT`, `lib/agents/cf-agents-worker.ts`). Label agents are NOT reachable from the app: UNVERIFIED that any UI calls them |
| 7 desks | workspaces with Library + Canvas | n/a | chat tools | same as Ask Artie | Vercel app | YES (desk routes in `app/api/desks`) |
| `apps/agent-runtime` (JobAgent + Workflow) | durable long-run chat jobs | n/a | 9 app tools via signed bridge | model chosen by `/api/chat` | Cloudflare Worker `artispreneur-agent-runtime` | `/api/health` `durableRuntime:true` means env vars are set on prod; Worker itself UNVERIFIED |
| `apps/data-api` (Agent Studio, REST, MCP) | per-artist persistent agents | 394 skills (per its README) | read-only industry views | n/a | Cloudflare Worker `artispreneur-data-api`; custom domains commented out pending Patrick | UNVERIFIED (custom domains not enabled per `wrangler.jsonc:80`) |

Count reconciliation: registry has 57 skills (33 shop, 24 internal). Marketplace has 48. All 33 registry `shop` skills
are in the marketplace; the other 15 marketplace skills are registry `internal` (artist-profile, artist-goals,
weekly-win-plan, brand-positioning, pr-campaign, media-outreach, playlist-outreach, booking-outreach,
directory-search, distribution-readiness, royalty-readiness, budget-planning, contract-intake,
legal-business-checklist, knowledge-ingestion). Registry says those are `subscription_only`
(`lib/rostr/skills.ts:84`), the marketplace sells them at $0. Two different entitlement truths (finding F6).
Registry skills with no marketplace row: 9 internal ones (epk-build, content-calendar, release-plan, royalty-gap-audit,
royalty-recovery-plan, artist-registration-plan, artist-news-check, royalty-coverage-audit, registry-lookup-worksheet).

## 2. Skill registry anatomy: one skill end to end

Worked example: **create-an-artist-bio** (the one skill that is fully wired on every layer). Registry row:
`lib/rostr/skill-registry.json` (`kind: shop`, `owner: brand-strategist`, `desk: press`).

Two live paths exist for a skill. Path A is the chat path (what artists use). Path B is the Rostr harness path
(API only; no UI caller found: `grep api/harness/runs` hits only the retired `/api/services/run` stub at
`app/api/services/run/route.ts:9-26`).

### Path A: chat (`/api/chat`)
1. Marketplace listing: `lib/skills/catalog.ts` `getSkills()` (48) and `lib/products.ts` (`isFreeSkillProduct`, `:345`).
2. Per-user access map: `lib/skills/access.ts:20` `getSkillAccessMap` (3 queries: profile tier, completed purchases,
   `service_previews`). Rule engine `lib/skills/access-rules.ts:21` `skillAccessFor`: subscribed -> `subscription`; owned or $0
   product -> `owned`; previews left and readable -> `preview`; otherwise `locked`. Preview-read error -> not `preview` (fail closed).
3. Index injected into the system prompt: `lib/skills/prompt.ts:16` `buildSkillIndex`, called at `app/api/chat/route.ts:~590`.
4. Model calls `use_skill`: `app/api/chat/tools.ts:798`. Locked skills return `{locked:true, unlock_url}` and no playbook
   (`tools.ts:809-818`).
5. Model calls `create_document` with `skill: "create-an-artist-bio"`: `tools.ts:502`, which calls `gateDeliverable`
   (`tools.ts:466`) -> `chargeSkillDeliverable` (`lib/skills/access.ts:79`). A `preview` is consumed here, at save time, via
   `authorizeServiceRun` (`lib/entitlements.ts`). EPK Builder additionally checks the $5.99 update credit (`access.ts:55-66`).
6. For bios the route short-circuits to a source-bound builder: `isBioCompletionRequest` -> `createBioDocumentTool`
   (`tools.ts:487`, `lib/agent/bio-completion.ts`) which refuses unlabelled lengths and unsupplied facts (`tools.ts:~530`).
7. Save to the desk Library (`desk_items`), receipt returns `item_id`; the prompt forbids claiming a save without it
   (`lib/agent/system-prompt.ts:45-54`).
8. NOTE: chat saves are NOT passed through `checkDraft`. Verification in chat is prompt rules plus per-tool validators
   (bio grounding, EPK `validate_epk`, contract `checkDraft` in `lib/contracts/agent.ts:221`).

### Path B: Rostr harness (reserve then execute)
| Step | Code |
|---|---|
| Reserve | `POST /api/harness/runs` `app/api/harness/runs/route.ts:18`. Auth 20, flag `ARTISPRENEUR_HARNESS_ENABLED` 21, goal <=6000 chars 29, SSN/ITIN regex refusal 47, rate limit 42, BYOK/AI-allowance 50-55, explicit-skill preflight 58-63, Jev routing 65-69 (Jev "is an evaluation signal, not an authorization check"), authoritative entitlement 70-73 |
| Manifest | `compileManifest` `lib/rostr/pal.ts:111` (deniedTools write_file/email_send/publish/charge; allowedTools filtered to read_file/list_dir at `:137`), then `applySkillContract` `lib/rostr/skills.ts:95` swaps in criteria from the agent folder manifest, else `CRITERIA[...]`, else a one-line default (`skills.ts:86`); `validateManifest` `pal.ts:167` |
| Persist | `hub.createRun` -> `rostr_runs` (Supabase, `lib/rostr/hub.ts`); `execution:"available"` only when `textWorkerEligible` (`lib/rostr/text-worker.ts:19`) |
| Execute | `POST /api/harness/runs/[runId]/execute` `app/api/harness/runs/[runId]/execute/route.ts:27` |
| Entitlement | BYOK path 57-62; else `checkRostrSkillAccess` `lib/rostr/skills.ts:117` (AI plan, all_access tier, internal skills subscription-only, free product, purchase, preview). Refusal 402 at `execute:67-68` BEFORE any claim or model call; store errors -> 503 (fail closed) |
| Claim | `claimRun` / `claimRunWithPreview` (preview consumed in same DB transaction, refunded on failure) / `claimRunByok`, `execute:73-92`; daily token budget -> 429 |
| Model | Optional Cloudflare Worker `execute:102-120` (non-BYOK only, any failure falls back); else `generateReviewDraft` `text-worker.ts:25`: system = agent instructions + playbook + `HARD_RULES` (`lib/rostr/hard-rules.ts:20`) + criteria; `openai/gpt-4o-mini` via `paidModel` (`lib/ai/provider.ts:61`) or BYOK `userModel`; 1800 output tokens, 12,000 char cap |
| Verify | `checkDraft(run.goal, text, criteria, evidenceId)` `execute:128` -> `unsourcedNumbers` (`verification.ts:84`), `unsourcedClaims` (`:166`), non-empty, no-completion-claims; `verifyCompletion` `verification.ts:23`. Human review is never auto-passed so `receipt.complete` is false (readback asserted at `execute:135-137`) |
| Settle + receipt | `hub.settleRun` (RPC) with token settlement, read-back of persisted run, `checkpoint` rows (`rostr_run_steps`), `recordUsage` (`rostr_usage_ledger`), `logRun` (`service_runs`) `execute:131-144` |
| Response | `{execution:"model_review_draft", backend, verified_complete:false, output, receipt}` `execute:145-148` |

The "saved deliverable" in Path B is a **run record**, not a Library item. `HARD_RULES` literally says "not a Library artifact".

## 3. Ask Artie request lifecycle (`app/api/chat/route.ts`, `POST` at `:248`, 1165 lines)

1. Parse body, sanitize messages and attachment ids (`:250-269`).
2. Auth: `getRequestUser()` (`:271`). Unauthenticated: only `anonTrial:true` allowed (else 401). Anonymous trial = 3 msgs/day per hashed IP
   (`reserveAnonTrial`), IP token bucket 10/h, free pool only, no tools, no account data (`:271-397`).
3. Rate limit `checkEndpointRateLimit(user.id,"chat")` (`:399`).
4. Credential resolution: `getUserKey` legacy BYOK (`:409`), `getPreferredByokKey` (`:413`); key-store failures return 503 and do not
   fall back to other billing (`:410,414`). Restricted-Gemini consent mode strips history/attachments (`:416,494`).
5. Model pick validated against `ARTISPRENEUR_SELECTABLE_MODELS` allowlist (`lib/agent/model-selection.ts`); own-key users cannot pick
   credit models (409, `:421-424`).
6. Entitlement / metering: free plan with credits off -> daily message count `reserveChatMessage` (`:437`, refunded if the turn fails);
   paid -> `reservePaidAi(CHAT_RESERVE_TOKENS)` or credits reservation (`:456`); `needsKey`/credit/store-error -> `noAiResponse` or 503 "paused rather than risking unbudgeted spend" (`:480-492`).
7. Context assembly into one system prompt: `SYSTEM_PROMPT` (`lib/agent/system-prompt.ts`), desk brief + soul
   (`buildDeskBrief`, `lib/desks/soul.ts`), account context (profile, roadmap, pending proposals, plan), reviewed website notes,
   saved artist memory, skill index, active-skill focus, artist uploads, RAG keyword/vector hits (`:520-635`).
8. Deterministic short-circuits that skip the model: bounded drafts, EIN checklist, catalog evidence export (`:~636-690`).
9. Routing (`:706-745`): BYOK (`buildByokModel`) -> legacy key (`userModel`) -> **free pool** when on the free plan
   (`resolveFreePoolCandidates`, OpenRouter `:free` allowlist only, `lib/ai/free-pool.ts`, `lib/model-router.ts:69-86`; "hard stop: never a paid model on the free path") -> **Vercel AI Gateway** `paidModel(selected ?? AI_MODEL ?? google/gemini-3.8-flash)` (`lib/agent/model.ts:8`). Vision attachments re-route on the paid path only.
10. Intent assessment (paid only): `evaluateArtistIntent` + `evaluateSkillIntent` (`lib/agent/jev.ts`) appended to the system prompt (`:772-798`).
11. Tool set (`:800-870`): research, memory, user MCP servers, `search_directory`, `create_document`, `compile_sandbox_deliverable`, `create_file`,
    `run_computer_code`, EPK tools, `create_video`, catalogue tools, and (only when the skill gate loaded) `use_skill`, `create_sub_agent`, roadmap/profile
    reads and two-turn-confirmed writes, `manage_contacts`, `manage_submissions`, `plan_royalty_registration`, plus `find_app_actions`/`run_app_action` (Composio). Free/BYOK turns get `costFreeTools` only.
12. Optional offload to the durable Cloudflare runtime when `LONG_RUN_BACKEND=cloudflare` (paid gateway turns only) `:874-925`.
13. `streamText` with `stepCountIs(maxSteps)` (paid 25, free/BYOK 10, `lib/agent/limits.ts`), final-step forcing, 280 s stream watchdog (`:950-1010`).
14. `onEnd` (`:1001`): empty-reply handling, free-pool failover (`createFallbackUIMessageStream`), `logRun` -> `service_runs` (`lib/cost.ts:72`), `settle(actual)` (credits via gateway generation ids `gatewayCostUsd`, or tokens), comp-account tracking, `recordAssistantTurn`, `flushLangfuse` (`:1063`). Errors: `refundMessage` + `settle(0)` (`:1148-1158`).

```mermaid
sequenceDiagram
    autonumber
    actor A as Artist
    participant C as /api/chat (Vercel)
    participant S as Supabase (auth, desks, ledgers)
    participant R as Router (model-router, free-pool)
    participant M as Model (BYOK / OpenRouter free / AI Gateway)
    participant T as Tools (skills, docs, directory, MCP)
    participant L as Ledger + Observability
    A->>C: POST message (+ deskId, skillSlugs, modelId)
    C->>S: getRequestUser, rate limit
    alt no session and anonTrial
        C->>R: free pool only, no tools (3 msgs/day)
    else signed in
        C->>S: getUserKey / getPreferredByokKey
        C->>S: reserveChatMessage (free) or reservePaidAi / credits (paid)
        S-->>C: allowed or 402/429/503 (fail closed)
        C->>S: load desk, profile, roadmap, memory, skill access map
        C->>R: scoreRequest, pick route
    end
    R-->>C: BYOK model | free-pool model | gateway model
    C->>M: streamText(system, history, tools, step cap)
    loop each step
        M->>T: tool call (use_skill, create_document, ...)
        T->>S: entitlement gate, save to Library, read data
        S-->>T: item_id or locked
        T-->>M: tool result
    end
    M-->>C: streamed text
    C->>C: strip unexecuted tool syntax, plain headings, empty-reply guard
    C-->>A: UI message stream (+ x-conversation-id)
    C->>S: recordAssistantTurn, settle or refund reservation
    C->>L: logRun to service_runs, Langfuse flush (not for BYOK or free)
```

## 4. Guardrail enforcement map

| Rule (AGENTS.md) | Enforced by | Test | Gap |
|---|---|---|---|
| 1. No mock data | Prompt rules `lib/agent/system-prompt.ts:24-54`; `logRun` records `mock:false`; `tests/langchain-tools.test.ts` bans old mock strings in `agents/langchain/tools.ts`; empty-state UI | no repo-wide guard | **`/api/rostr/compress` (public, no auth) returns hard-coded "verified" results** (`plan:"ai-unlimited"`, `dailyCap:5000000`, `byokEncrypted:true`); `/api/rostr/qa` is public and runs `testingAgent.runFullAudit()`. Both 200 on prod today. Used by `components/rostr/MasterRostrDashboard.tsx` |
| 2. Everything works / no stub flows | `textWorkerEligible` -> `execution:"unavailable"`; cloudflare `501 skill_not_ready` for 14 `needs-tools` skills; `MUSIC_CONTRACT_FINDER` returns 503 `artifact_missing` | `tests/harness/execute-route.test.mts:250` | 54 of 57 registry skills reserve a run that can never execute; `create_sub_agent` is a workspace container, not an agent (tools.ts:837 comment); AGENTS_INVENTORY marks 32 entries "Production" |
| 3. No invented facts | `checkDraft` `lib/rostr/verification.ts:206`; `HARD_RULES`; Worker `src/core/run.ts:119`; contracts `lib/contracts/agent.ts:221` | `tests/harness/claims.test.ts` (7), `agents.test.ts`, `execute-route.test.mts:225` | Chat path (the main surface) does not run `checkDraft` on saved docs. `CalibratedTruthGuard` (`lib/rostr/truth-guard.ts`) is imported only by `testing-agent.ts` and a script, not by chat or harness. Checker is regex-heuristic: lowercase names and 1-2 digit numbers pass; computed numbers (budget totals) fail closed |
| 4. Human-review criterion | `HUMAN_REVIEW_CRITERION` `pal.ts:195`; required by `validateAgentManifest` `pal.ts:215`; never auto-passed in `checkDraft`; execute asserts `receipt.complete===false` `execute:135`; Worker approval route `src/core/run.ts:147-155` | `agents.test.ts:14,25,46` | `applySkillContract` (`skills.ts:86`) falls back to `CRITERIA[...]` or a default that **omit** the human-review criterion, and `validateManifest` (`pal.ts:167`) does not require it. Only 3 skills are executable so impact is latent. Chat has no receipt at all |
| 5. Build before branding | process rule | none | n/a |
| Entitlements fail closed | `checkRostrSkillAccess` `skills.ts:117`; 402 before claim `execute:67`; store error -> 503 `execute:65`; `skillAccessFor` `access-rules.ts:21`; Worker ticket fails closed `cloudflare/src/core/ticket.ts:71` | `execute-route.test.mts:180,201,327`; `cf-agents-worker.test.ts` | `gateDeliverable` returns `null` (allow) when `gate` is undefined or `slug` omitted (`tools.ts:467`); `skillGate` is undefined if the access-map query throws (`route.ts:585-591`), so `create_document` runs ungated. Only the one paid skill (EPK Builder) is exposed; UNVERIFIED whether `build_complete_epk` has its own gate on that path |
| Manifests narrow | `validateAgentManifest` `pal.ts:200-221` (read-only tools, maxSteps<=12, unknown keys, projectId); `compileManifest` filters tools `pal.ts:137`; build fails on any invalid manifest `scripts/build-agents.ts:55`; Worker refuses any agent with tools `run.ts:51`; covenant `allowed_tools: []` for all 58 (script) | `agents.test.ts:25-46` | `validateManifest` allows `maxSteps` up to 100 and `autonomous` escalation (`pal.ts:176-181`), wider than the 12 policy, though `compileManifest` hardcodes 12 |
| Generated file not hand-edited | header banner, `scripts/build-agents.ts --check` inside `npm test` (package.json `test`), CI `npm test` | **verified today: `build-agents.ts --check` prints both generated files up to date; `agents.test.ts` + `claims.test.ts` 11/11 pass** | Banner says `npx tsx scripts/build-agents.ts`; AGENTS.md says `npm run agents:build` (same effect). No guard against a stale `cloudflare/src/registry.generated.ts` outside Worker CI |

## 5. MCP and external surfaces

**Unified MCP** `https://www.artispreneur.com/mcp` (`app/mcp/route.ts` -> `lib/mcp/unified.ts`, tools in `lib/mcp/public.ts`,
`account.ts`, `royalties-tools.ts`). Stateless Streamable HTTP, JSON only. Live `tools/list` returned 27:
- 12 no-auth read-only: get_pricing, check_release_readiness, list_desks, list_skills, get_skill, get_desk_prompt, plan_release, find_skills,
  get_epk_outline, royalty_projection_calculator, verify_isrc_release, validate_release_pack.
- 2 no-auth widgets: render_release_checklist, render_epk_outline.
- 13 OAuth2 (account): whoami, search_directory, list_contacts, list_catalog, list_deliverables, list_royalty_destinations, list_royalty_runs (read-only);
  **add_contact, save_deliverable, upsert_catalog_track, build_epk, queue_action_draft, plan_royalty_registration** (writes, `readOnlyHint:false`).
- Auth: OAuth 2.1 code+PKCE, token verified per request (`lib/mcp/oauth.ts`), per-tool `securitySchemes`, `_meta["mcp/www_authenticate"]` challenge. Prompts expose desk starters.
- Other endpoints: `/api/mcp` (legacy JSON tool gateway v2.1.0, anonymous GET works), `/mcp/account` (OAuth-only), `/mcp/royalties`, executor tools (`lib/mcp/executor-*.ts`), `/api/mcp-servers` (artist's own MCP servers for chat, `lib/mcp-client`).
- Tests: `tests/mcp*.test.ts` (in `npm test` chain; `mcp-unified` passes 14/14 under `--conditions=react-server`), `.github/workflows/mcp.yml` runs only `tests/mcp.test.ts`.
- **Doc drift:** `docs/public-mcp.md` says 10 public + 6 account + 2 render (18); live is 27. `chatgpt-plugin/plugin.json` says "Ten public read-only tools". Plugin README says "All 48 skills".
- `docs/chatgpt-app-release.md` (7 Oct 2026) is a "candidate, not published or approved" checklist. Publication status in the ChatGPT store: UNVERIFIED.
- Root `mcp.json` is a **dev-tool config** (Composio gmail/drive/calendar, github, postgres, filesystem), not the Artispreneur server. The postgres entry reads `${DATABASE_URL}`; do not use against prod.

**ChatGPT plugin** `chatgpt-plugin/` (plugin.json, mcp.json `auth.type: mixed`, 2 workflow skills release-checklist and epk-outline) and `plugins/artispreneur/` (v2.0.0, 95 skill folders, claims "48 artist skills plus a 42-role label team with optional live tools"). `harness/{chatgpt,claude,grok,generic-mcp}` are READMEs and manifests for the same endpoint.

**Claude plugins** `claude-plugins/` (marketplace `artispreneur`, repo `diamitani/artispreneur-claude-plugins`): 56 plugin dirs = 1 bundle + 48 single-skill + 7 desk-agent plugins. Generated by `npm run claude-plugins:build` -> `scripts/build-claude-plugins.ts` / `lib/integrations/claude-plugins.ts`. All read-only, draft-first, `.mcp.json` points to the public `/mcp` (no sign-in). **Drift found:** `tests/claude-plugins.test.ts` "committed files match the generator" FAILS today: `claude-plugins/plugins/artispreneur/skills/create-an-epk/SKILL.md` is stale vs the generator (source skill got the G1-G7 EPK pipeline text after the $19.99 EPK work, commit c4952c2). That test is **not in the `npm test` chain**, so CI cannot catch it.

**Connected-app tools** (Gmail, Drive, Calendar via Composio): `find_app_actions` / `run_app_action`, reads run, outward actions wait for artist approval (`app/api/chat/app-tools.ts`).

## 6. The Cloudflare backends

Three separate Workers exist; do not conflate them.

| Worker | Source | Purpose | State |
|---|---|---|---|
| `artispreneur-agents` | `cloudflare/` | 58 covenant agents, single-pass no-tool drafts, ticketed | **DEPLOYED**: `GET https://artispreneur-agents.patrick-diamitani.workers.dev/healthz` -> 200 `{"ok":true,"agents":58,"configured":true,"model_provider":"vercel"}`. `DEPLOY.md` says deployed 2026-11-30 with Patrick's approval. `cloudflare/README.md` and `AGENTS.md` still say "not deployed / nothing wired" (stale) |
| `artispreneur-agent-runtime` | `apps/agent-runtime/` | durable long-run chat jobs (Workflows, DO) behind `LONG_RUN_BACKEND=cloudflare` | prod `/api/health` `durableRuntime:true` (env set); Worker deploy itself UNVERIFIED |
| `artispreneur-data-api` | `apps/data-api/` | Agent Studio, REST `/v1`, MCP `/mcp`, runs; custom domains commented out pending Patrick (`wrangler.jsonc:80`) | UNVERIFIED |

`artispreneur-agents` readiness:
- Wired: `lib/agents/cf-agents-worker.ts` (HMAC ticket, 120 s TTL, one-time nonce) used by the execute route; prod `/api/health` -> `cfAgentsWorker:true`, so URL + secret + enabled flag are set on prod. Which agents are routed (`CF_AGENTS_WORKER_AGENTS`, default `artist-bio` only) is UNVERIFIED. Only `artist-bio`, `social-content`, `video-treatment` can ever route (`ROSTR_SKILL_TO_WORKER_AGENT`). The other 55 agents are deployed but unreachable from any app code path.
- Runtime: model through Vercel AI Gateway, `DEFAULT_MODEL openai/gpt-4.1-mini`; Anthropic models 403 on the free gateway tier. Engine `src/core/run.ts` enforces tickets, 422 without facts, 501 for `needs-tools`, `checkDraft`, Durable Object per (agent, artist), 30-day retention, Analytics Engine contract.
- CI: `.github/workflows/ci.yml` job `cloudflare-agents` runs verify, dry-run bundle, workerd smoke; never deploys.
- Local check today: `cloudflare/test/*.test.ts` 16/18 pass; the 2 failures are `ERR_MODULE_NOT_FOUND` because `cloudflare/node_modules` is not installed in this sandbox (environmental, not a repo defect; UNVERIFIED in CI).
- Remaining before it can be the real backend: (1) app never calls `approveWorkerRun`/`readWorkerRun` (no UI), so Worker runs stay `draft_pending_review` forever and the app's own receipt is used; (2) Worker reports no token usage so the full 10,000-token reservation is settled; (3) 14 skills `needs-tools` and the whole label team have no app entry point; (4) no knowledge-base retrieval (`retrieval: none`) and no agent-to-agent routing; (5) source of truth is duplicated for the 3 rostr agents (`agents/<slug>` and `cloudflare/agents/<slug>`); verified identical today by script but guarded only for criteria; (6) decision on Anthropic access/credits; (7) alerts in Cloudflare Notifications are described, not verified; (8) reconcile doc claims (README 57/58, "not deployed").

## 7. Findings

Severity: H = violates a product-bar rule in prod, M = misleading or latent gap, L = hygiene.

| # | Sev | Finding | Evidence |
|---|---|---|---|
| F1 | H | Public unauthenticated `/api/rostr/compress` returns fabricated "verified" results ("ai-unlimited", `dailyCap 5000000`, `byokEncrypted true`, venue routing, publishing splits). Violates rule 1. `/api/rostr/qa` is also public and runs the full test agent. Both 200 on prod | `app/api/rostr/compress/route.ts:10-60`; `app/api/rostr/qa/route.ts:7-12`; curl 2026-12-02 |
| F2 | M | Only 3 of 57 registry skills (and 3 of 58 Cloudflare agents' app routes) can execute. 54 skills reserve a run then report `execution:"unavailable"`. `AGENTS_INVENTORY.csv` marks 32 rows "Production" including non-music items (`unleash-your-sales-greatness`, `uysg-*`) and a mistyped id `create-an-epker`; `AGENTS_MASTER.md` says "6 Platform Desks" (actual 7) and "Production Canonical Reference" | `lib/rostr/agents.ts:10`; `agents/AGENTS_INVENTORY.csv`; `agents/AGENTS_MASTER.md` |
| F3 | M | Harness (`/api/harness/runs*`) is enabled on prod but has no UI caller; `/api/services/run` is a 410 stub pointing at it | grep; `app/api/services/run/route.ts` |
| F4 | M | Dead duplicate files with numeric prefixes: `lib/rostr/12-text-worker.ts` (own copy of HARD_RULES), `13-hub.ts` (differs by the paid-AI claim RPC, line 126), `14-skills.ts` (identical), `app/api/chat/11-route.ts`, `app/api/harness/runs/15-route.ts`, `lib/ai/2-user-key.ts`, `3-provider.ts`, `6-paid-budget.ts` (differ), `4-plans.ts`, `5-entitlement.ts` (identical). Nothing imports them (grep) | file diffs; `grep` for imports empty |
| F5 | M | `claude-plugins` generated output is stale (create-an-epk); its test is not in the `npm test` chain | `tests/claude-plugins.test.ts` fails today; `package.json` test script lacks it |
| F6 | M | 15 skills are registry `internal` (subscription-only) but sold at $0 in the marketplace and MCP | `lib/rostr/skills.ts:84` vs `lib/products.ts` (47 of 48 free) |
| F7 | M | Tests that exist but are outside `npm test` and CI: `claude-plugins`, `complete-toolkit`, `rostr-runtime-and-workspaces`, `durable-jev-integration`, `intent-router`, `stream-budget`, `artie-usage`, `tool-installations`, `tools-showcase`, `ws3/9/10/11/12*`, `marketing-*`, `music-home`, `health-sidebar-copy`, `smtp-send` (20 files, none referenced by package.json or any workflow). `.github/workflows/mcp.yml` runs only `tests/mcp.test.ts` | `comm` of tests/ vs package.json |
| F8 | M | Doc count drift: `AGENTS.md` "57 agents", `cloudflare/README.md` "58" (table sums 57; `hubspot-marketing-manager` is the 58th), `apps/data-api/README.md` "54 agents / 394 skills", Worker `/healthz` 58, `docs/public-mcp.md` 18 tools vs 27 live, `cloudflare/README.md` "Not deployed yet" vs `DEPLOY.md` deployed and prod flag on | files cited |
| F9 | M | Human-review criterion is not required by `validateManifest` or by `applySkillContract` fallbacks, only by `validateAgentManifest`; 11 hard-coded `CRITERIA` entries and the default lack it. Latent (not executable today) | `lib/rostr/skills.ts:26-88`; `pal.ts:167` |
| F10 | M | Entitlement fails open in two chat paths: `gateDeliverable` allows when `gate` undefined or `skill` slug omitted; `skillGate` is undefined when `getSkillAccessMap` throws. Exposure limited to the single paid skill | `app/api/chat/tools.ts:467`; `route.ts:585-591` |
| F11 | M | `CalibratedTruthGuard` and `lib/rostr/pop.ts` / `testing-agent.ts` are not part of any customer request path; `pop` is exposed on `/api/rostr/pop` (auth required) | grep |
| F12 | L | `validateManifest` permits `maxSteps` to 100 and `autonomous` escalation; policy says <=12 and `compileManifest` hardcodes it, but the gate itself is wider than policy | `pal.ts:173-181` |
| F13 | L | `lib/rostr/skills.ts` header says "Generated from the 51 tracked ... skill-registry.yaml entries"; registry JSON has 57; `agents/manifests/skill-registry.yaml` count not re-verified | `skills.ts:1-2` |
| F14 | L | Two truth sources for the three Rostr agents (`agents/<slug>` and `cloudflare/agents/<slug>`); identical today (script), guarded only for criteria | `cloudflare/README.md` last paragraph |
| F15 | L | Agent-count claim in marketing/plugins ("42-role label team") is true as specs only: no label agent has an in-app execution path | section 1 |
| F16 | L | `create_sub_agent` tool name is historical: it creates a workspace, not an agent (documented in code) | `tools.ts:837-841` |
| F17 | L | Root `mcp.json` is dev tooling; `probe.tmp.mjs`, `artispreneur-epk-agent 2/`, `misc/`, `paperclip-master/`, `lead-scrapers/` at repo root look like stray artifacts (not audited) | `ls` |

### Verified clean (positive evidence)
- `scripts/build-agents.ts --check`: both generated files up to date; byte-for-byte comparison of instructions, playbook, manifest and all 7 desk souls to their sources: no drift.
- All 3 agent manifests and all 58 covenants: `allowedTools: []`, `maxSteps` 12, human-review criterion present (script over covenants).
- `tests/harness/agents.test.ts` + `claims.test.ts`: 11/11 pass. `tests/mcp-unified.test.ts` 14/14, `cf-agents-worker.test.ts`, `desk-souls.test.ts`, `skills-load.test.ts` pass.
- Free pool hard-rejects non-allowlisted or non-`:free` models (`lib/model-router.ts:77`); BYOK errors never fall back to platform credits (`lib/ai/provider.ts:72`).
- Prod `/api/health` (no secret values): `ok:true`, `aiGateway`, `freePool`, `byok`, `harness`, `durableRuntime`, `cfAgentsWorker`, `stripeMode:"live"` true; `geminiFree`, `videoRender`, `mlcLookup` false.

UNVERIFIED list: which Worker agents prod routes; deployment of `apps/agent-runtime` and `apps/data-api`; ChatGPT app store status; Claude plugin marketplace repo contents vs this tree; CI results; `AI_MODEL` / `ARTISPRENEUR_SELECTABLE_MODELS` values on prod; `agents/manifests/*.yaml` registries (read only by name).
