# Artispreneur data API + Agent Studio (Cloudflare Worker)

Phase 1 of the **Artispreneur Data Layer** plan, the durable runs, and
**Agent Studio**: every Artispreneur agent rebuilt as a persistent,
standalone agent with its own memory and computer. One Worker, four doors:

| Door | Address | Who uses it | Auth |
| --- | --- | --- | --- |
| Agent Studio | `/` (app) and `/agents/studio-agent/<user>.<agent>` | Paid members | Signed token from artispreneur.com |
| REST | `/v1/*` | Apps and developers | None (100 calls a day per IP) |
| MCP | `/mcp` | Claude, ChatGPT, Cursor and other AI apps | None (same limit) |
| Runs | `/v1/runs/*` | artispreneur.com only | Shared secret (`RUNS_INTERNAL_TOKEN`) |

## Agent Studio (plain English)

**What it is.** A standalone app (in the spirit of OpenClaw-style personal
agents) where an artist opens any of the 54 Artispreneur agents and works
with it on a project. Each artist gets *their own copy* of each agent.

**What each agent has**

| | What it means | Where it lives |
| --- | --- | --- |
| Memory | The whole conversation, plus notes it keeps about you. Refresh, close the tab, come back next week: it's all there. | The agent's own Durable Object (SQLite) |
| A computer | A private `/workspace` folder: `profile/facts.md`, `deliverables/`, `approved/`, `notes/`, `inbox/`. With Workers Paid, also a sandboxed JavaScript runner (`exec`). | Cloudflare Computer workspace |
| Skills | Its skills from `agents/` (394 across the team), loaded only when needed. It can also use skills you drop into `/workspace/.agents/skills/`. | Compiled into the Worker |
| Industry data | Read-only venues, press, curators, events, opportunities (never contact emails/phones). | Supabase public views |
| Teammates | `hand_off` writes a brief into another agent's inbox. You decide when it starts. | Agent-to-agent RPC |
| A review queue | Finished drafts are fact-checked by code against *your* facts, then wait for your Approve / Ask for changes. | `lib/rostr/verification.ts` |

**What no agent can do:** send email or DMs, post, sign, file, pay, or log
into your accounts. Every agent is told this, and has no tool that could.

**The rebuild.** `npm run studio:build` compiles every agent folder
(`agents/agents/*` = 12 Artist Team, `agents/label-team/*` = 42 Label Team,
`agents/skills/*` = the shared skill library) into one standard and fails if
anything is broken: missing soul or skills, a hand-off to an agent that
doesn't exist, a bad skill name, or an unverified number like "41k
directory" (scrubbed until the real directory count is confirmed). CI runs
`studio:check` so the compiled file can't go stale.

**Sign-in.** artispreneur.com → `/api/studio/session` checks you're signed in
and on All-Access, Pro or Label, then sends you to the Studio with an
8-hour signed token. Free plan → pricing page. Not configured → off (503).
Each WebSocket is checked: valid token, and the agent's name must start with
*your* user id, so nobody can open someone else's agents.

**Cost.** Durable Objects and files: free plan. The code runner (Dynamic
Workers) **requires Workers Paid ($5/month)**; on the free plan, delete the
`worker_loaders` block in `wrangler.jsonc` and agents keep everything except
`exec`. Long agent turns can also exceed the free plan's per-request CPU
limit, so Workers Paid is recommended for real use. Model cost is per turn
through the Vercel AI Gateway (`STUDIO_MODEL`, default Claude Sonnet 4.5).
The bundle is ~2.7 MB gzipped (free limit 3 MB, paid 10 MB).

**Try it locally (no AI key needed to click around)**

```bash
cd apps/data-api
npm install
cp .dev.vars.example .dev.vars   # set STUDIO_SESSION_SECRET (32+ chars), keep STUDIO_DEV_MODE=true
npm run dev                       # builds the app, then http://localhost:8787
```

Click **Use a local test session**. Without `AI_GATEWAY_API_KEY` the agents
show "offline" honestly, but files, facts, reviews and the inbox all work.
Add the key to `.dev.vars` to chat for real.

## How the pieces fit (plain English)

```
            ┌──────────── Cloudflare Worker (src/index.ts) ────────────┐
 apps ─────▶│ REST /v1 (Hono, src/app.ts) ─┐                           │
 AI apps ──▶│ MCP /mcp (src/mcp.ts) ───────┼─▶ tools.ts ─▶ store.ts ───┼──▶ Supabase
            │                              │   (same rows    (reads the │    (public views:
            │ RateLimiter Durable Object ◀─┘    for both)    public     │     no emails,
            │  (one counter per IP per day)                  view only) │     no phones)
            │                                                           │
 site ─────▶│ Runs /v1/runs ─▶ SkillRunAgent Durable Object (one per run)│
            │    draft  ── Vercel AI SDK → AI Gateway (any model)       │
            │           └─ LangChain .withRetry() + .withFallbacks()    │
            │    verify ── lib/rostr/verification.ts checkDraft (code)  │
            │    revise ── once, only if a fact check failed            │
            │    judge  ── LangChain ChatOpenAI judge (advisory only)   │
            │    wait   ── artist approves or rejects                   │
            └───────────────────────────────────────────────────────────┘
```

- **Durable agents (Cloudflare Agents SDK).** Each run is its own Durable
  Object with its own SQLite database. After every step the whole run is
  saved (`setState`) and the next step is queued as an alarm (`schedule`).
  If Cloudflare restarts the machine mid-step, the alarm fires again and the
  run continues from the last saved step. A failed step retries after 5s,
  then 10s, then stops in `failed` with the step it failed on; `POST
  /v1/runs/{id}/retry` picks up from exactly there.
- **Vercel AI SDK** makes every model call through the Vercel AI Gateway, so
  the model is a setting (`MODEL_PRIMARY`, `MODEL_FALLBACK`), not code.
- **LangChain** adds durability around each call (two tries per model, then
  the fallback model) and runs the evals (`npm run evals`, with `.batch()`
  and an LLM judge that returns structured scores).
- **Patrick's rules are enforced in code, not prompts:** every draft goes
  through `checkDraft` (invented numbers, names, links, "I sent it" claims);
  the judge can recommend but never pass a check; a run is never `complete`
  until the artist approves (`HUMAN_REVIEW_CRITERION`).

## What works today, and what does not yet

Works now:
- `/v1/venues`, `/v1/contacts`, `/v1/search` over the existing directory
  (public fields only; emails and phones are removed, including from free text).
- `/v1/skills`, `/v1/skills/{slug}`, `/v1/agents` from the same public catalog
  as the site's `/mcp`.
- MCP tools: `search_music_industry`, `find_venues`, `find_contacts`,
  `find_events`, `find_opportunities`, `list_skills`, `get_skill`, `report_issue`.
- Durable runs for the three no-tool agents in `agents/` (artist bio, social
  content, video treatment).

Not live until a step only Patrick can take:
- **Events and opportunities** return `results: []` with a "not loaded yet"
  notice until migration `042_data_layer_spine.sql` is applied and an
  ingestion job fills them (ingestion is Phase 3).
- **`report_issue` / `POST /v1/feedback`** need migration 042 and the
  service-role key.
- **Runs** stay switched off (503) until `RUNS_INTERNAL_TOKEN` and
  `AI_GATEWAY_API_KEY` are set. The site does not call `/v1/runs` yet; wiring
  it in (after the entitlement check) is the next step.
- No member keys, OAuth or paid tiers yet (Phase 3). Contact details are
  never served by this Worker.

## Run it on your computer

```bash
cd apps/data-api
npm install
cp .dev.vars.example .dev.vars   # then fill in the values
npm run dev                       # http://localhost:8787
```

Try it:

```bash
curl "http://localhost:8787/v1/venues?city=chicago"
curl "http://localhost:8787/v1/skills/create-an-artist-bio"
npx @modelcontextprotocol/inspector   # then connect to http://localhost:8787/mcp
```

Start a durable run (needs `RUNS_INTERNAL_TOKEN` and `AI_GATEWAY_API_KEY` in `.dev.vars`):

```bash
curl -X POST http://localhost:8787/v1/runs \
  -H "Authorization: Bearer YOUR_RUNS_INTERNAL_TOKEN" -H "Content-Type: application/json" \
  -d '{"skill":"create-an-artist-bio","goal":"Write my bio","facts":"Name: ... Genre: ... City: ...","requested_by":"artist-id"}'
```

Then `GET /v1/runs/{id}` (same header) until `status` is `awaiting_review`,
and `POST /v1/runs/{id}/approve` with `{"reviewer":"artist-id"}`.

## Checks

```bash
npm run typecheck     # regenerates binding types from wrangler.jsonc (`wrangler types`), then TypeScript
npm test              # 38 tests: privacy, rate limits, auth, durable runs, LangChain fallback, eval scorer,
                      #   the 54-agent rebuild, Studio tokens, access gate, review queue
npm run studio:build  # rebuild all agents after editing agents/ (studio:check verifies)
npm run build:check   # agent catalog fresh + Studio app build + bundle like Cloudflare, no deploy
npm run evals         # real model calls (costs a few cents): golden + red-team cases
```

The repo root must have `npm install` run too: the Worker reuses `lib/`.

**Types and runtime date.** `Env` is generated from `wrangler.jsonc` by
`wrangler types` (never hand-written); only the optional secrets are typed
by hand in `src/env.d.ts`. Don't add a `secrets` block to `wrangler.jsonc`:
with one, `wrangler dev` loads only the listed names from `.dev.vars`.
`compatibility_date` is 2026-11-30 (new module registry, `Request.signal`,
Node 24 reporting); it was verified locally on workerd 2026-11-27 across
REST, MCP, durable runs, Studio agents and the app. Review
[compatibility flags](https://developers.cloudflare.com/workers/configuration/compatibility-flags/)
before moving it again.

## Deploy (Patrick only)

Production deploys, DNS and the database migration wait for Patrick's OK.

1. Apply `supabase/migrations/042_data_layer_spine.sql` in the Supabase SQL editor.
   Decide the plan: Workers Paid ($5/mo) for the agents' code runner, or
   delete the `worker_loaders` block to stay on the free plan.
2. Log in and set the secrets (each command asks you to paste the value):
   ```bash
   npx wrangler login
   npx wrangler secret put SUPABASE_ANON_KEY
   npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY
   npx wrangler secret put AI_GATEWAY_API_KEY
   npx wrangler secret put RUNS_INTERNAL_TOKEN
   npx wrangler secret put STUDIO_SESSION_SECRET
   ```
   Put the same `STUDIO_SESSION_SECRET`, and `STUDIO_URL=https://agents.artispreneur.com`,
   in the site's Vercel environment. Never set `STUDIO_DEV_MODE` on a deployed Worker.
3. Put the project URL in `wrangler.jsonc` → `vars.SUPABASE_URL`.
4. `npm run deploy:preview` uploads a preview version you can test.
5. When it looks right: `npx wrangler deploy`, then uncomment the `routes`
   block in `wrangler.jsonc` for `agents.`, `api.` and `mcp.artispreneur.com`.
7. Add an "Open Agent Studio" link on the site pointing at `/api/studio/session`
   (not added yet, so there's no dead button before the Studio is live).
6. Add it to Claude Code: `claude mcp add --transport http artispreneur https://mcp.artispreneur.com/mcp`

Free-plan fit: the bundle is about 1.2 MB gzipped (limit 3 MB). Each public
call uses one Worker request plus one Durable Object request for the rate
limit, inside the 100,000-a-day free allowance.
