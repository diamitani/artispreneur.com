# Artispreneur agents on Cloudflare

**The one agent runtime.** All 58 Artispreneur agents, restructured into one format, and the durable
background-job engine (long, tool-using runs such as EPK builds and file generation) are served by this one
Cloudflare Worker, `artispreneur-agents`. There is no other agent Worker: the former `apps/agent-runtime`
Worker was merged in as `src/jobs/`, and the unused `agent-worker` stub was deleted.
The app-side switch-over for draft runs is behind a flag that is off by default (see `DEPLOY.md`).

| What | Where |
|---|---|
| The 58 agents | `agents/<slug>/` (index: [AGENT_INDEX.md](AGENT_INDEX.md)) |
| Package format, every field | [FORMAT.md](FORMAT.md) |
| Copyable skeleton | `agent-template/` (`npm run agent:new`) |
| Worker runtime | `src/` (`src/core` is pure TypeScript, tested in Node; `src/agent.ts` is the thin Durable Object shell) |
| Background jobs | `src/jobs/` (durable Workflow loop, tool bridge back to the app, job Durable Object). Routes `/jobs`, HMAC-signed |
| Platform observability contract | `contracts/platform-observability.v1.json` |
| Shared eval cases | `evals/platform-core.json` |
| Deploy runbook | [DEPLOY.md](DEPLOY.md) |

## How a run works

```
Artispreneur app                         Cloudflare Worker                          Durable Object (agent, artist)
checks entitlement  ─ signed ticket ─▶  verify ticket (fails closed)  ─ RPC ─▶   claim one-time nonce
                                                                                  one model call via AI Gateway
                                                                                  deterministic fact checks
                                       ◀──────────── draft + receipt ────────────  store run (SQLite)
artist reviews  ───── approve ticket ─▶ approve  ─────────────────────────────▶  human-review check passes
```

- **Entitlements fail closed.** The app mints a short-lived HMAC ticket per request (`src/core/ticket.ts`). Missing, expired, replayed, wrong agent/scope/subject, or no configured secret: refused. The Agents SDK's public routing is deliberately not used.
- **No invented facts.** A run needs artist-supplied `facts` (else `422`). The draft is checked by `lib/rostr/verification.ts` (the same checker the Next app uses): numbers, names, links and handles must come from the facts, and the draft may not claim anything was sent or saved.
- **Drafts are drafts.** Status is `draft_pending_review` until the artist approves. The receipt only reads complete after the human-review criterion passes. A draft that fails the fact checks cannot be approved.
- **No tools.** `allowed_tools` is `[]` for every agent; the engine refuses to run an agent that has any.

## Two ways in, one runtime

| Door | Route | Auth | Used for |
|---|---|---|---|
| Ticketed draft runs | `POST /v1/agents/<slug>/runs` (+ read, approve) | one-time entitlement ticket (`AGENTS_TICKET_SECRET`) | the 58 agents' skills: one fact-checked draft the artist approves |
| Background jobs | `POST /jobs`, `GET/DELETE /jobs/:id` | HMAC-signed request (`AGENTS_SHARED_SECRET`, defaults to `AGENTS_TICKET_SECRET`) | long, multi-step, tool-using work started from Ask Artie (`lib/agent/long-run.ts`) |

Both use the same Worker, the same model gateway settings (`MODEL_PROVIDER`, `AI_GATEWAY_API_KEY` / Cloudflare AI Gateway), the same
Workers Logs and Analytics Engine, and the same secret by default. In the app one URL and one secret configure both
(`lib/agent/runtime-config.ts`). Live chat streaming (`/api/chat`) stays in the Next app: it is the front door that decides
whether a turn runs inline or goes to this Worker.

Background jobs, in short: the app sends the exact system prompt, history and tool list, then a Cloudflare Workflow runs the
model → tool → model loop, each call a retried step. App tools run back in the app through a signed bridge (`/api/agent-jobs/tools`),
the same code chat uses. Job state lives in one Durable Object per artist; every read re-checks the user id. Details of the
contract: `lib/agent/job-contract.ts`.

## What is real and what is not

Runs for real: the Worker, tickets, Durable Object state, the model call through AI Gateway, the fact checks, approval, observability, evals.

Not built (so labeled, not faked):
- **10 skills are blocked on tools** (directory search, uploads, transcription, profile writes...). Refused with `501 skill_not_ready`.
- **Sub-agents are checklists inside one prompt**, not parallel model calls. The old multi-stage pipelines and label-team handoffs are kept as `specified-not-executed` specs.
- **No knowledge-base retrieval** (`retrieval: none`). Catalogued only.
- **No agent-to-agent routing.** A person carries handoffs.
- The Next.js app calls this Worker only behind `CF_AGENTS_WORKER_ENABLED` (Rostr execute route, `artist-bio` first; see DEPLOY.md). Off by default.

Known limits to expect in real use: the fact checker is strict, so a draft that states a *computed* number (a budget total, a split) will be flagged `verification_failed` even when the arithmetic is right. That is the intended fail-closed behavior; relaxing it means extending `lib/rostr/verification.ts`, not routing around it.

## Commands (run in `cloudflare/`)

```bash
npm install
npm run verify          # registry fresh + all 58 agents valid + typecheck + tests + offline evals
npm run smoke           # end-to-end on the real Workers runtime (workerd): draft runs, then background jobs, with fake gateway and app
npm run smoke:jobs      # only the background-jobs half of the smoke
npm run deploy:dry-run  # bundle check; deploys nothing
npm run evals:live      # real model; needs MODEL_PROVIDER=vercel + AI_GATEWAY_API_KEY (or the Cloudflare gateway vars)
npm run agents:build    # after editing any agents/<slug>/ folder: regenerates src/registry.generated.ts and AGENT_INDEX.md
npm run agent:new -- my-agent "My Agent"
```

## Where the agents came from

A one-time migration (December 2026) converted the old agent folders into this layout. The old `agents/agents/` and `agents/label-team/` folders and the migration script have since been deleted; skill `source:` lines that point at them are kept as provenance only.

| Family | Count | From | Notes |
|---|---|---|---|
| vertical | 12 | `agents/agents/*` | `soul.md` → `covenant.md`; their Fastify servers were not carried over: the pipelines only flipped a status flag without doing any work |
| rostr | 3 | `agents/{artist-bio,social-content,video-treatment}` | completion criteria are identical to the legacy manifests (a test guards this until cutover) |
| label-team | 42 | `agents/label-team/*` | `SOUL.md` → covenant, each `SKILLS.md` section → one skill, direct reports → sub-agent references. `distribution-manager` exists in two families, so the label one is `label-distribution-manager` |

The folders under `cloudflare/agents/` are the source of truth: edit them directly. The downloads catalogue ships these packages. The three Rostr review agents (`artist-bio`, `social-content`, `video-treatment`) also still exist in the repo's top-level `agents/` folder, which the Next app compiles into `lib/rostr/agents.generated.ts`, so a change to one of those three must be made in both places.
