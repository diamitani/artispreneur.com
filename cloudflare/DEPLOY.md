# Deploying the agents Worker

Production deploys wait for Patrick's explicit word (AGENTS.md). Nothing below has been run.
CI only bundles (`deploy:dry-run`) and smoke-tests locally; it never deploys.

## One-time Cloudflare setup (dashboard, about 10 minutes)

1. **Account ID**: done. `vars.CF_ACCOUNT_ID` in `wrangler.jsonc` is set to the account id (not a secret).
2. **AI Gateway**: AI → AI Gateway → Create gateway named `artispreneur-agents` (or change `vars.AI_GATEWAY_ID`). Turn on **Authenticated Gateway** and create a token.
3. **Provider key**: in the gateway, store your Anthropic key (BYOK) so the Worker never holds it. Confirm `DEFAULT_MODEL` (`anthropic/claude-sonnet-5-5`) is a model that key can use.
4. **Analytics Engine**: nothing to create; the dataset `artispreneur_agent_events` is created on first write. Workers Logs and traces are already enabled in `wrangler.jsonc` (`observability`).

## Secrets (never committed)

```bash
cd cloudflare
npx wrangler secret put CF_AIG_TOKEN            # the AI Gateway token from step 2
npx wrangler secret put AGENTS_TICKET_SECRET    # generate: openssl rand -base64 48
```

Put the same `AGENTS_TICKET_SECRET` in the Next app's environment (Vercel) so it can mint tickets.

## Deploy

```bash
npm run verify && npm run smoke
npx wrangler deploy
curl https://artispreneur-agents.<your-subdomain>.workers.dev/healthz   # {"ok":true,"agents":57,"configured":true}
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
| `CF_AGENTS_WORKER_AGENTS` | optional, default `artist-bio`; later `artist-bio,social-content,video-treatment` |

Start with `artist-bio`, compare against the in-app drafts, then widen. To turn it off: remove `CF_AGENTS_WORKER_ENABLED` (or set it to anything but `true`) and redeploy.

## Watching it

- **Workers Logs** (dashboard → Worker → Observability): one JSON event per step, filterable by `agent`, `skill`, `status`, `trace_id`. Events are the ones in `contracts/platform-observability.v1.json`. `agent.contract.violation` should never appear: alert on it.
- **Analytics Engine** dataset `artispreneur_agent_events`: one datapoint per finished run (blob and double order is fixed by the contract). Example SQL: `SELECT blob1 AS agent, blob3 AS status, count() FROM artispreneur_agent_events GROUP BY agent, status`.
- **AI Gateway** dashboard: cost and latency per request, tagged with agent, skill and run id (never artist data).
- Alert targets (set in Cloudflare Notifications): error rate > 2% over 15 min, verification failures > 25% over 1 h, any contract violation.

## Rollback

Nothing depends on this Worker while `CF_AGENTS_WORKER_ENABLED` is off, and with it on a Worker failure falls back to the in-app path. To stop it: remove the flag in the app, or `npx wrangler delete`. Run history lives in the per-artist Durable Objects and expires after 30 days (state-index retention).
