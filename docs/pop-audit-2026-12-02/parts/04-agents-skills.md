# Part 04 — Agent setup, skills and MCP (audit 2026-12-02)

Status: DRAFT 1 (census written first; sections 2-7 are refined below as the audit continues).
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
| Skill source folders | 58 | `agents/skills/*` (one more than registry: `epk-build` + `create-an-epk` etc. both listed; see findings) | `ls agents/skills | wc -l` |
| Registry skills that can actually execute through the harness | **3** of 57 | create-an-artist-bio, generate-social-media-content, write-music-video-treatment | `TEXT_WORKER_SKILLS` in `lib/rostr/agents.ts:10`; asserted in `tests/harness/agents.test.ts` |
| Claude plugins | see section 5 | `claude-plugins/plugins/*` | pending |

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
