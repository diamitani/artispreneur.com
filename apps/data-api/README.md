# Artispreneur data API (Cloudflare Worker)

Phase 1 of the **Artispreneur Data Layer** plan, plus the durable agents.
One Worker on Cloudflare's free plan with three doors:

| Door | Address | Who uses it | Auth |
| --- | --- | --- | --- |
| REST | `/v1/*` | Apps and developers | None (100 calls a day per IP) |
| MCP | `/mcp` | Claude, ChatGPT, Cursor and other AI apps | None (same limit) |
| Runs | `/v1/runs/*` | artispreneur.com only | Shared secret (`RUNS_INTERNAL_TOKEN`) |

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
npm run typecheck     # TypeScript
npm test              # 28 tests: privacy, rate limits, auth, durable runs, LangChain fallback, eval scorer
npm run build:check   # bundles exactly like Cloudflare, no deploy
npm run evals         # real model calls (costs a few cents): golden + red-team cases
```

The repo root must have `npm install` run too: the Worker reuses `lib/`.

## Deploy (Patrick only)

Production deploys, DNS and the database migration wait for Patrick's OK.

1. Apply `supabase/migrations/042_data_layer_spine.sql` in the Supabase SQL editor.
2. Log in and set the secrets (each command asks you to paste the value):
   ```bash
   npx wrangler login
   npx wrangler secret put SUPABASE_ANON_KEY
   npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY
   npx wrangler secret put AI_GATEWAY_API_KEY
   npx wrangler secret put RUNS_INTERNAL_TOKEN
   ```
3. Put the project URL in `wrangler.jsonc` → `vars.SUPABASE_URL`.
4. `npm run deploy:preview` uploads a preview version you can test.
5. When it looks right: `npx wrangler deploy`, then uncomment the `routes`
   block in `wrangler.jsonc` for `api.` and `mcp.artispreneur.com`.
6. Add it to Claude Code: `claude mcp add --transport http artispreneur https://mcp.artispreneur.com/mcp`

Free-plan fit: the bundle is about 1.2 MB gzipped (limit 3 MB). Each public
call uses one Worker request plus one Durable Object request for the rate
limit, inside the 100,000-a-day free allowance.
