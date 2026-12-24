# Deploying the agents Worker

Deployed 2026-11-30 with Patrick's approval: Worker `artispreneur-agents` at https://artispreneur-agents.patrick-diamitani.workers.dev (58 agents, Vercel AI Gateway).
CI only bundles (`deploy:dry-run`) and smoke-tests locally; it never deploys.

## Redeploys: Workers Builds (Git-connected, connected 2026-12-13)

Patrick connected this existing Worker to GitHub in the Cloudflare dashboard
(Workers & Pages -> `artispreneur-agents` -> Settings -> Builds -> Connect), so
redeploys no longer need a Cloudflare API token copied into GitHub, CI, or chat:
Cloudflare generates and holds the build token itself. Runtime secrets already
set on the Worker (`AI_GATEWAY_API_KEY`, `AGENTS_TICKET_SECRET`, optional
`AGENTS_SHARED_SECRET` / `CF_AIG_TOKEN`) are not build variables and stay in place.

Build settings:

- Repository: `diamitani/artispreneur.com`, production branch `main`
- Root directory: `/cloudflare`
- Build command: `npm ci --prefix .. && npm ci && npm run verify`
  (the root install is required because the Worker imports shared code from
  `../../../lib/*`; `verify` is the pre-deploy gate because Workers Builds
  does not wait for GitHub CI)
- Deploy command: `npx wrangler deploy`
- Preview builds: off until Durable Object / Workflow preview bindings are
  configured deliberately
- Build watch paths (include): `cloudflare/*`, `lib/rostr/verification.ts`,
  `lib/rostr/pal.ts`, `lib/agent/job-*.ts`, `lib/agent/long-run.ts`,
  `lib/desks/souls.generated.ts`, `lib/epk/variants.ts`, `package.json`,
  `package-lock.json` (mirrors `.github/workflows/cloudflare-agents.yml`, so
  unrelated site pushes do not redeploy the Worker)

A push to `main` touching a watch path builds and deploys. After a deploy,
check `GET /healthz` shows `"jobs_configured": true`. `apps/data-api` is
deliberately not connected this way; it is not production-approved yet.

## One-time Cloudflare setup (dashboard, about 10 minutes)

1. **Account ID**: done. `vars.CF_ACCOUNT_ID` in `wrangler.jsonc` is set to the account id (not a secret).
2. **Model gateway**: the Worker calls models through **Vercel AI Gateway** (`MODEL_PROVIDER=vercel`, `MODEL_BASE_URL=https://ai-gateway.vercel.sh/v1`), the same gateway and BYOK credentials the site uses. Done: a dedicated Vercel AI Gateway key ("artispreneur-agents Cloudflare Worker", expires 2027-11-30) is the Worker secret `AI_GATEWAY_API_KEY`.
   - `DEFAULT_MODEL` is `openai/gpt-4.1-mini`. On Vercel's free tier, OpenAI and Google models work; Anthropic models (`anthropic/claude-sonnet-5.5`, `-4.5`, `haiku-4.5`) answer 403 "Free tier users do not have access to this model" until the team adds AI Gateway credits or an Anthropic BYOK credential in Vercel. Model ids are Vercel's (`https://ai-gateway.vercel.sh/v1/models`).
   - Fallback: `MODEL_PROVIDER=cloudflare` uses Cloudflare AI Gateway `artispreneur-agents` (created, authentication on) with the secret `CF_AIG_TOKEN` (set). It needs a provider key stored in that gateway or Cloudflare credits.
3. **Analytics Engine**: enabled on the account; the dataset `artispreneur_agent_events` is created on first write. Workers Logs and traces are already enabled in `wrangler.jsonc` (`observability`).

## Background jobs (merged in from the former `artispreneur-agent-runtime` Worker)

The same Worker also serves durable background jobs (`/jobs`, source in `src/jobs/`). Deploying this version adds a Durable
Object class (`JobAgent`, migration `v2`) and a Workflow (`artispreneur-agents-job`; the old Worker keeps `artispreneur-agent-job`, and Workflow names are unique per account) to `artispreneur-agents`. It needs the
**Workers Paid** plan (Workflows and long jobs). No new secret is required: job requests are signed with `AGENTS_TICKET_SECRET`
unless you set `AGENTS_SHARED_SECRET`. `ALLOWED_APP_ORIGINS`, `MAX_STEPS` and `MAX_OUTPUT_TOKENS` are plain vars in `wrangler.jsonc`.

Cutting chat's background jobs over from the old Worker (do these in order; each step is reversible until the last):

1. Deploy this Worker (`npx wrangler deploy`). Check `GET /healthz` shows `"jobs_configured": true`.
2. In Vercel (Production only), set `CF_AGENTS_WORKER_URL` and `AGENTS_TICKET_SECRET` (the same values the draft runs use), then **delete `CF_AGENTS_URL` and `CF_AGENTS_SECRET`** (they override the two above and still point at the old Worker). Keep `LONG_RUN_BACKEND=cloudflare`. Redeploy the site.
3. Start one small background job from Ask Artie (for example an EPK build) and confirm it finishes and the reply lands in the chat.
4. When no old jobs are still running, delete the old Worker: `npx wrangler delete --name artispreneur-agent-runtime`. Its job history (Durable Object storage) is deleted with it; completed jobs are already saved to the artists' chats.

Rollback before step 4: put `CF_AGENTS_URL` / `CF_AGENTS_SECRET` back to the old Worker's values and redeploy the site.

## Secrets (never committed)

```bash
cd cloudflare
npx wrangler secret put AI_GATEWAY_API_KEY      # Vercel AI Gateway API key (MODEL_PROVIDER=vercel)
npx wrangler secret put AGENTS_TICKET_SECRET    # generate: openssl rand -base64 48 (also signs background-job requests)
npx wrangler secret put AGENTS_SHARED_SECRET    # optional: only if jobs should use a different secret (app: CF_AGENTS_SECRET)
npx wrangler secret put CF_AIG_TOKEN            # optional: only for MODEL_PROVIDER=cloudflare
```

Put the same `AGENTS_TICKET_SECRET` in the Next app's environment (Vercel) so it can mint tickets.

## Deploy

Backup route if Workers Builds is ever disconnected: add the repository secret `CLOUDFLARE_API_TOKEN`, then run **Deploy Cloudflare agents Worker** from the Actions tab. It verifies, deploys and checks `/healthz`. By hand:

```bash
npm run verify && npm run smoke
npx wrangler deploy
curl https://artispreneur-agents.patrick-diamitani.workers.dev/healthz   # {"ok":true,"agents":58,"configured":true,"model_provider":"vercel"}
npm run evals:live -- --agent artist-bio                                # one real-model check
```

## Cutover from the Next app (code shipped, off by default)

The app side is `lib/agents/cf-agents-worker.ts`, used by the Rostr execute route
(`app/api/harness/runs/[runId]/execute/route.ts`):

1. After the route's existing entitlement check and run claim, a non-BYOK run whose skill maps to an enabled agent mints a one-time ticket (scope `run`, subject = skill id, ttl 120 s, fresh nonce) and calls `POST /v1/agents/<slug>/runs` with `x-artispreneur-ticket`. Body: `{ skill, facts }` where `facts` is the artist's own request text.
2. The draft comes back and goes through the same deterministic checks, settlement and usage ledger as before. The response gains `backend: "cloudflare_agents"` and `worker_run_id`. The Worker does not report token usage yet, so the run settles its full token reservation.
3. **Any Worker failure falls back to the in-app draft** (logged as `cf_agents_worker_fallback` with the status and safe error code), so turning the flag on cannot break a run. BYOK runs never leave the app.
4. `readWorkerRun` / `approveWorkerRun` (scopes `read` / `approve`, subject = run id) are in the client for the review step; no UI calls them yet.
5. `/api/health` reports `checks.cfAgentsWorker` (presence only).

Turn it on (Vercel → artispreneur-com → Production env vars, then redeploy):

| Name | Value |
| --- | --- |
| `AGENTS_TICKET_SECRET` | same value as the Worker secret (32+ chars, sensitive) |
| `CF_AGENTS_WORKER_URL` | `https://artispreneur-agents.patrick-diamitani.workers.dev` |
| `CF_AGENTS_WORKER_ENABLED` | `true` |
| `CF_AGENTS_WORKER_AGENTS` | optional, default `artist-bio`; every harness skill: `artist-bio,social-content,video-treatment,contracts-agent` (contracts-agent runs the contract, license and split-sheet skills) |

Start with `artist-bio`, compare against the in-app drafts, then widen. To turn it off: remove `CF_AGENTS_WORKER_ENABLED` (or set it to anything but `true`) and redeploy.

## Artie on the Worker, and the house pool for free artists (off by default)

Artie (`/api/artie/run`) can draft on this Worker instead of in the app. One Vercel env var decides who:

| `ARTIE_VIA_AGENTS_WORKER` | Who goes to the Worker |
| --- | --- |
| unset | nobody (Artie drafts in the app, as before) |
| `paid` | All Access, Pro and Label artists without their own key, on the main model (the gateway). They skip the free-run trial. |
| `all` | paid as above, plus free artists on the **house pool** (below) |

Artie's two skills map to `artist-bio/create-an-artist-bio` and `distribution-manager/release-plan`. Artists using their own key never leave the app. Any Worker failure falls back to the in-app draft (OpenRouter free models as backup).

### House pool: the cheaper model for free artists

A run with `"pool": "house"` (Artie for free artists, or a background job whose `run.pool` is `house`) runs on `HOUSE_MODEL`. By default that is `nvidia/nemotron-3.5-lightning-free` (set in `wrangler.jsonc`, $0 on the Vercel AI Gateway free tier) on the same gateway and key as everything else; no extra secret, no credits. `HOUSE_MODEL_REASONING=off` asks the gateway to turn its long thinking off so runs finish in time. Free-tier requests are rate limited; a 429 falls back to the app's OpenRouter free models. AI Gateway BYOK (for example your own NVIDIA key) needs purchased gateway credits, so it isn't used here. Without `HOUSE_MODEL` the Worker answers `503 house_unconfigured` and the app falls back.

To point the house pool at your own endpoint instead (for example Ollama on a VM), set all three:

```bash
npx wrangler secret put HOUSE_MODEL_API_KEY   # the bearer token your VM's proxy checks
# in wrangler.jsonc "vars", or the dashboard:
#   HOUSE_MODEL_BASE_URL  https://<your-vm-domain>/v1   (https only)
#   HOUSE_MODEL           the model name Ollama serves, e.g. gpt-oss:120b-cloud or qwen3:8b
```

`/healthz` gains `house_configured`. The house pool pins every agent to `HOUSE_MODEL`.

What the VM needs: Ollama running (signed in to ollama.com for `-cloud` models), the model pulled, and an HTTPS reverse proxy (for example Caddy with a domain) that checks `Authorization: Bearer <HOUSE_MODEL_API_KEY>` and forwards `/v1/*` to `127.0.0.1:11434`. Open ports 80 and 443 in the Oracle security list and the VM firewall. Never expose port 11434 directly.

`MODEL_PROVIDER=ollama` (aliases `openai-compatible`) is also accepted for the **main** model, with `MODEL_BASE_URL` (https) and the secret `MODEL_API_KEY`; it pins every agent to `DEFAULT_MODEL`.

## Watching it

- **Workers Logs** (dashboard → Worker → Observability): one JSON event per step, filterable by `agent`, `skill`, `status`, `trace_id`. Events are the ones in `contracts/platform-observability.v1.json`. `agent.contract.violation` should never appear: alert on it.
- **Analytics Engine** dataset `artispreneur_agent_events`: one datapoint per finished run (blob and double order is fixed by the contract). Example SQL: `SELECT blob1 AS agent, blob3 AS status, count() FROM artispreneur_agent_events GROUP BY agent, status`.
- **AI Gateway** dashboard: cost and latency per request, tagged with agent, skill and run id (never artist data).
- Alert targets (set in Cloudflare Notifications): error rate > 2% over 15 min, verification failures > 25% over 1 h, any contract violation.

## Rollback

Nothing depends on this Worker while `CF_AGENTS_WORKER_ENABLED` is off, and with it on a Worker failure falls back to the in-app path. To stop it: remove the flag in the app, or `npx wrangler delete`. Run history lives in the per-artist Durable Objects and expires after 30 days (state-index retention).
