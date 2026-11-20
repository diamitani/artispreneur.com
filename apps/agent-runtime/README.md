# Artispreneur agent runtime (Cloudflare Worker)

Durable, long-running jobs for the AI agent team. The site (Next.js on
Vercel) stays the front end; jobs that outgrow one chat request run here.

**What goes here.** When `LONG_RUN_BACKEND=cloudflare` is set on the site, a
chat turn becomes a background job when it is an explicit "background job"
ask, an EPK build, a file to generate (DOCX / XLSX / PPTX / PDF), or a
multi-step run (full campaign, release plan, …). Paid gateway turns only:
BYOK keys and the free pool never leave the app. Image turns stay inline.
Everything else runs in chat exactly as before. Without the env vars nothing
changes at all.

## How it works (plain English)

```
 artist ──▶ /api/chat (Vercel) ── long task? ──▶ POST /jobs (signed) ──▶ JobAgent (Durable Object, one per artist)
              │  builds the same system prompt,                               │  stores the job in its SQLite
              │  agent soul, history and tool list                            ▼
              │                                                 AgentJobWorkflow (Cloudflare Workflow, one per job)
              │                                                   model-1 ─▶ tool-1-1-… ─▶ progress-1 ─▶ model-2 … (each a retried step)
              │                                                   │  model calls: AI Gateway (OpenAI-compatible)
  chat card polls  ◀── GET /api/agent-jobs/:id ◀── GET /jobs/:id  │  app tools:  POST /api/agent-jobs/tools (signed)
  /api/agent-jobs/:id                                             ▼
  reply saved to chat ◀── POST /api/agent-jobs/callback (signed) ◀─ done / failed
```

- **Durable.** Every model call and every tool call is its own named
  Workflow step. A crash, deploy or flaky model resumes from the last finished
  step instead of starting over. Model steps retry 4× (exponential, from 10 s),
  tool steps 3×; 4xx answers don't retry. A job can run for hours (each step
  up to 30 min). Jobs default to 40 model steps (`AGENT_JOB_MAX_STEPS` on the
  site, hard cap 50); at the cap the agent writes an honest summary.
- **Same agents.** The site sends the exact system prompt the chat would use
  (shared prompt + the team agent's soul + account context + skills). Jobs
  sent with only a prompt fall back to the same souls (`lib/desks/souls.generated.ts`).
- **Same tools.** App tools run in the app through the signed tool bridge,
  using the same code as chat: `search_directory`, `create_document`,
  `compile_sandbox_deliverable`, `create_file`, `validate_epk`,
  `build_complete_epk`, `use_skill`, `get_roadmap`, `get_profile`.
  `report_progress` and `get_epk_variant_spec` run inside the Worker. Account
  writes (roadmap, contacts, submissions), connected apps, sub-agents, video
  and computer use are not available to background jobs; they stay in live chat
  where the artist confirms them.
- **Files** land in Supabase storage via the app (`agent-files` bucket, owner-
  checked `/api/files/<id>` links), the same as chat. Job state and results
  live in the artist's Durable Object (SQLite).
- **Progress** is a step counter plus one plain-English line
  (`report_progress`), shown on the chat card. The card polls
  `/api/agent-jobs/:id`; the completion callback also saves the reply and file
  links to the conversation so they're there after a reload.
- **Spend.** The chat turn's credit / token reservation stays open while the
  job runs; the callback settles it at the real AI Gateway cost (generation
  ids), or keeps the reservation when the cost is unknown.

### Security

- Every call is HMAC-SHA256 signed (`lib/agent/job-signing.ts`): app → Worker
  with audience `worker`, Worker → app with audience `app`, over
  method + path + query + body hash + timestamp (5-minute window). A signature
  for one direction can't be replayed in the other. Constant-time compare.
- Fails closed: no `AGENTS_SHARED_SECRET` (32+ chars) on the Worker → `/jobs`
  answers 503; no `CF_AGENTS_SECRET` on the site → the bridge and callback
  answer 503 and chat stays inline.
- One Durable Object per artist, and every read re-checks the user id.
- The Worker only calls origins in `ALLOWED_APP_ORIGINS` (https only).
- The tool bridge only runs allow-listed tools, rebuilt for the job's artist
  with the same tier and skill gates as chat.

## HTTP contract

| Method | Path | Body / result |
| --- | --- | --- |
| GET | `/health` | `{ ok, configured }` (no auth) |
| POST | `/jobs` | `LongRunJob` (`lib/agent/long-run.ts`) → `202 { jobId, state }`; the same `(userId, idempotencyKey)` returns the existing job with `200` |
| GET | `/jobs/:id?user=<id>` | `LongRunStatus`: `state` (queued, running, succeeded, failed, cancelled), `progress` 0–1, `step`, `label`, `result { text, files, usage, generationIds }` |
| DELETE | `/jobs/:id?user=<id>` | cancel → `204` |
| GET | `/jobs?user=<id>` | that artist's recent jobs |

Types for both sides: `lib/agent/job-contract.ts`.

## Cost: what the $5 Workers Paid plan covers

Durable Objects (SQLite) and Workflows exist on the free plan, but free
Workers get only 10 ms of CPU per request and low daily limits, which long
agent jobs outgrow. **Workers Paid ($5/month minimum)** raises CPU per
request, includes millions of requests and CPU-milliseconds a month, and lifts
the Durable Object and Workflows limits. Waiting on the model is network time,
not CPU, so a typical job uses very little. Model tokens are billed separately
by the AI Gateway, the same as chat. The bundle is about 440 KB gzipped.

## Deploy (Patrick only; nothing here is deployed by CI)

1. **Plan:** Cloudflare dashboard → Workers & Pages → Plans → **Workers Paid** ($5/month).
2. **Install** (from the repo root, then here):
   ```bash
   npm install
   cd apps/agent-runtime && npm install
   ```
3. **Log in and deploy:**
   ```bash
   npx wrangler login
   npx wrangler deploy
   ```
   Note the URL it prints, e.g. `https://artispreneur-agent-runtime.<your-subdomain>.workers.dev`.
4. **Secrets** (each command asks you to paste the value):
   ```bash
   openssl rand -hex 32              # copy this: it's the shared secret
   npx wrangler secret put AGENTS_SHARED_SECRET
   npx wrangler secret put MODEL_API_KEY   # your Vercel AI Gateway API key (same as the site's AI_GATEWAY_API_KEY)
   ```
   Optional: `CF_AIG_TOKEN`, only if you point `MODEL_BASE_URL` at an
   authenticated Cloudflare AI Gateway.
5. **Check:** `curl https://artispreneur-agent-runtime.<your-subdomain>.workers.dev/health`
   should say `"configured": true`.
6. **Site env vars** (Vercel → artispreneur-com → Settings → Environment Variables, **Production only**):
   | Name | Value |
   | --- | --- |
   | `LONG_RUN_BACKEND` | `cloudflare` |
   | `CF_AGENTS_URL` | the Worker URL from step 3 |
   | `CF_AGENTS_SECRET` | the same value as `AGENTS_SHARED_SECRET` |
   | `AGENT_JOBS_APP_URL` | `https://www.artispreneur.com` (where the Worker calls back) |

   Optional: `LONG_RUN_TRIGGERS` (e.g. `explicit,epk` to start small),
   `AGENT_JOB_MAX_STEPS` (default 40). Keep them off Preview: preview URLs sit
   behind Vercel Authentication, so the Worker can't call back into them.
7. **Redeploy** the site so the new env vars load.

To turn it off, remove `LONG_RUN_BACKEND` (or set it to anything else) and
redeploy: chat goes back to running everything inline.

Settings in `wrangler.jsonc → vars`: `MODEL_BASE_URL` (default Vercel AI
Gateway `https://ai-gateway.vercel.sh/v1`; Cloudflare AI Gateway's
`…/compat` endpoint also works), `DEFAULT_MODEL` (only for prompt-only jobs;
the site sends its own model), `MAX_STEPS`, `MAX_OUTPUT_TOKENS`,
`ALLOWED_APP_ORIGINS`.

## Develop and check

```bash
npm run typecheck     # TypeScript (types from `npm run types` = wrangler types)
npm test              # loop, model client, validation, signing, bridge (node:test)
npm run build:check   # bundle exactly like Cloudflare, no deploy
npm run smoke         # real workerd: signed job → workflow → fake model + fake app → result + callback, plus cancel
npm run dev           # local Worker on :8787 (copy .dev.vars.example to .dev.vars)
```

Local end to end with the site: run this Worker with
`ALLOWED_APP_ORIGINS=http://localhost:3000` in `.dev.vars`, and the site with
`LONG_RUN_BACKEND=cloudflare`, `CF_AGENTS_URL=http://localhost:8787` and the
same secret in `.env.local`.

## Other Cloudflare folders in this repo

- `cloudflare/` (57 agents, signed tickets, offline evals, no tools) is left
  as is: it's a different design (one Durable Object per agent × artist,
  no Workflows, no tools) and reusing it wasn't trivial. Retire or merge it in
  the agent-setup cleanup.
- `apps/data-api/` (REST, MCP, Agent Studio, one-shot `SkillRunAgent` runs) is
  a separate Worker; nothing here depends on it.
