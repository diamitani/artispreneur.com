# Deploying the agents Worker

Production deploys wait for Patrick's explicit word (AGENTS.md). Nothing below has been run.
CI only bundles (`deploy:dry-run`) and smoke-tests locally; it never deploys.

## One-time Cloudflare setup (dashboard, about 10 minutes)

1. **Account ID**: Workers & Pages overview, copy the Account ID into `vars.CF_ACCOUNT_ID` in `wrangler.jsonc`. It is not a secret.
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

## Cutover from the Next app (not done yet)

1. In the app's server code, after the existing entitlement check, mint a ticket with `signTicket` from `cloudflare/src/core/ticket.ts` (scope `run`, subject = skill id, ttl ≤ 300 s, fresh nonce per request) and call `POST /v1/agents/<slug>/runs` with header `x-artispreneur-ticket`.
2. Body: `{ "skill": "<skill id>", "goal": "<optional>", "facts": "<text the artist supplied>" }`. Response: `{ run_id, status, draft, receipt, trace_id }`.
3. Approval: `POST /v1/agents/<slug>/runs/<run_id>/approve` with a ticket of scope `approve`, subject = run id. Read: `GET .../runs/<run_id>` with scope `read`.
4. Put it behind a flag, start with one Rostr agent (`artist-bio`), compare against the existing harness, then widen.

## Watching it

- **Workers Logs** (dashboard → Worker → Observability): one JSON event per step, filterable by `agent`, `skill`, `status`, `trace_id`. Events are the ones in `contracts/platform-observability.v1.json`. `agent.contract.violation` should never appear: alert on it.
- **Analytics Engine** dataset `artispreneur_agent_events`: one datapoint per finished run (blob and double order is fixed by the contract). Example SQL: `SELECT blob1 AS agent, blob3 AS status, count() FROM artispreneur_agent_events GROUP BY agent, status`.
- **AI Gateway** dashboard: cost and latency per request, tagged with agent, skill and run id (never artist data).
- Alert targets (set in Cloudflare Notifications): error rate > 2% over 15 min, verification failures > 25% over 1 h, any contract violation.

## Rollback

Nothing depends on this Worker until the app is wired to it. To stop it: remove the flag in the app, or `npx wrangler delete`. Run history lives in the per-artist Durable Objects and expires after 30 days (state-index retention).
