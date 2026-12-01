# Artispreneur agents on Cloudflare

All 58 Artispreneur agents, restructured into one format and served by one Cloudflare Worker.
Not deployed yet; the app-side switch-over is in place behind a flag that is off by default (see `DEPLOY.md`).

| What | Where |
|---|---|
| The 58 agents | `agents/<slug>/` (index: [AGENT_INDEX.md](AGENT_INDEX.md)) |
| Package format, every field | [FORMAT.md](FORMAT.md) |
| Copyable skeleton | `agent-template/` (`npm run agent:new`) |
| Worker runtime | `src/` (`src/core` is pure TypeScript, tested in Node; `src/agent.ts` is the thin Durable Object shell) |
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
npm run smoke           # end-to-end on the real Workers runtime (workerd) with a mock AI Gateway
npm run deploy:dry-run  # bundle check; deploys nothing
npm run evals:live      # real model; needs MODEL_PROVIDER=vercel + AI_GATEWAY_API_KEY (or the Cloudflare gateway vars)
npm run agents:build    # after editing any agents/<slug>/ folder: regenerates src/registry.generated.ts and AGENT_INDEX.md
npm run agent:new -- my-agent "My Agent"
```

## Where the agents came from

`npm run agents:migrate` converted the legacy folders (left untouched) into this layout:

| Family | Count | From | Notes |
|---|---|---|---|
| vertical | 12 | `agents/agents/*` | `soul.md` → `covenant.md`; their Fastify servers were not carried over: the pipelines only flipped a status flag without doing any work |
| rostr | 3 | `agents/{artist-bio,social-content,video-treatment}` | completion criteria are identical to the legacy manifests (a test guards this until cutover) |
| label-team | 42 | `agents/label-team/*` | `SOUL.md` → covenant, each `SKILLS.md` section → one skill, direct reports → sub-agent references. `distribution-manager` exists in two families, so the label one is `label-distribution-manager` |

After this first migration the folders under `agents/` are the source of truth: edit them directly. Until cutover the legacy folders still power the Next app (`lib/rostr/agents.generated.ts`, the downloads catalogue), so changes to the three Rostr agents must be made in both places.
