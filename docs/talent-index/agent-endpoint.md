# Music Talent Index agent endpoint

Local build, Dec 20, 2026. Not deployed. Production migration, push, merge,
deploy, and any public claim require Patrick's separate approval.

Agents call tools, not the spreadsheet. The agent endpoint exposes the
canonical Talent Index graph through REST and an MCP-compatible JSON-RPC
endpoint, reusing the existing search/profile code over
`talent_entities_public` and the existing claim/contact/correction queues.
There is no parallel database and no second claim/contact implementation.

## Privacy contract

- Public responses carry public fields plus `contact_route_exists` only.
  Private emails, phones, raw source rows, and internal IDs are never
  returned, and private fields are rejected as search filters.
- `find_contact_route`, `claim_talent_entity`, and `submit_correction`
  require a signed-in Artispreneur user (session cookie or Supabase bearer
  token). Unauthenticated calls fail with HTTP 401 (REST) or an `isError`
  tool result carrying status 401 (MCP).
- Contact routing queues a request for review (`queued_not_sent`). Nothing
  is sent and no private value is returned by default. This does not change
  Patrick's free signed-in directory contact access decision; it is the
  agent surface, which stays value-free.
- Claims and corrections create pending review records. Nothing is
  published until reviewed. Correction values must not embed email
  addresses or phone numbers.
- Counts are canonical entities under deterministic entity-resolution
  rules. They do not claim verified unique people or organizations, and no
  largest-index claim is made anywhere in this surface.
- Rate limits: agent routes are limited per IP (anonymous) or per user
  (signed-in) through the existing endpoint rate limiter; the MCP route
  also uses the existing MCP origin allowlist and per-IP guard. Contact,
  claim, and correction writes keep their existing per-user limits and
  audit-log inserts because they delegate to the existing handlers.

## Tools

| Tool | Auth | What it does |
| --- | --- | --- |
| `search_talent` | public | Search by `q`, `entity_type`, `category`, `role`, `genre`, `skill`, `instrument`, `city`, `state`/`region`, `country`, `organization`, `language`, `availability`, `verified_only`, `contact_route_only`, `sort`, `limit` (max 50), `offset`. |
| `get_talent_entity` | public | One public entity by `entity_id`. |
| `find_similar_talent` | public | Comparable entities from shared public roles/genres/skills/instruments/geography/organization/type, with reasons. |
| `find_contact_route` | signed-in | Route existence only; with `purpose` + `message`, queues a contact request. Sends nothing. |
| `claim_talent_entity` | signed-in | Starts a claim (`evidence`, `message`); pending review or existing artist claim flow. |
| `submit_correction` | signed-in | Structured correction to a public `field`; pending review. |
| `get_index_stats` | public | Aggregate counts by entity type, contact-route and verified/claimed totals, freshness. Aggregate only. |

`category` maps to `entity_type` when it names one (`venue`, `label`, ...),
otherwise to `role` (workbook categories such as radio/playlist are roles
in the canonical graph). Platform filtering is not available in V1 because
public platform identifiers are not projected yet; passing `platform`
returns a 422 instead of silently unfiltered results.

## REST routes

All under the agent namespace so existing routes are untouched:

- `GET /api/talent-index/agent/search?city=Chicago&role=artist&contact_route_only=true&limit=10`
- `GET /api/talent-index/agent/entities/{entity_id}`
- `GET /api/talent-index/agent/entities/{entity_id}/similar?limit=10`
- `POST /api/talent-index/agent/entities/{entity_id}/contact-requests`
  body `{}` for existence only, or `{"purpose": "...", "message": "..."}`
  to queue (201).
- `POST /api/talent-index/agent/entities/{entity_id}/claims`
  body `{"evidence": ["social_profile"], "message": "..."}`
- `POST /api/talent-index/agent/entities/{entity_id}/corrections`
  body `{"field": "city", "value": "Chicago"}`
- `GET /api/talent-index/agent/stats`
- `GET /api/talent-index/agent/tools` (tool discovery; no entity data)
- `POST /api/talent-index/agent/mcp` (MCP JSON-RPC)

Errors are `{ "error": "...", "code": "...", "reasons": [...] }` with
401 authentication, 404 entity/tool, 422 validation, 429 rate limit, 503
Talent Index not connected (migration not applied), 502 upstream failure.

## MCP

Streamable HTTP JSON-RPC at `POST /api/talent-index/agent/mcp`, using the
existing MCP transport guards (origin allowlist, per-IP rate limit, 16 KB
body bound, protocol-version check). Supported methods: `initialize`,
`ping`, `tools/list`, `tools/call`, notifications (202). Tool results carry
`structuredContent` plus a JSON text block; tool errors return `isError`
with `_meta["talent-index/error"] = { status, code, reasons? }`.

This is a dedicated Talent Index MCP endpoint. It is deliberately not merged
into the unified `/mcp` server in this change; folding the seven tools into
the unified server is a separate decision for Patrick.

Example calls:

```bash
# initialize
curl -s -X POST http://localhost:3000/api/talent-index/agent/mcp \
  -H 'content-type: application/json' \
  -H 'accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"example-agent","version":"0.1"}}}'

# search_talent
curl -s -X POST http://localhost:3000/api/talent-index/agent/mcp \
  -H 'content-type: application/json' \
  -H 'accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"search_talent","arguments":{"city":"Chicago","role":"artist","contact_route_only":true,"limit":10}}}'

# get_index_stats
curl -s -X POST http://localhost:3000/api/talent-index/agent/mcp \
  -H 'content-type: application/json' \
  -H 'accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"get_index_stats","arguments":{}}}'
```

Signed-in tools need the caller's Artispreneur session cookie or a Supabase
bearer token in the `Authorization` header. Never put contact emails or
phones in tool arguments; they are rejected where they could be published
and never needed for routing.

## Local smoke

```bash
cd ~/workspace/artispreneur-talent-index-v1
npx tsx --test tests/talent-index-agent.test.ts tests/talent-index.test.ts
npx tsc --noEmit
npm run dev   # http://localhost:3000
```

Without Supabase env / migration 063 applied, expect:

- `GET /api/talent-index/agent/tools` → 200 with the seven tool definitions.
- `GET /api/talent-index/agent/stats` and `.../search` → 503
  `talent_index_unavailable` (honest empty state, no sample data).
- `GET /api/talent-index/agent/search?email=x@example.invalid` → 422.
- Unauthenticated `POST .../contact-requests` / `.../claims` → 401.
- MCP `initialize` and `tools/list` → 200; `tools/call get_index_stats` →
  `isError` with status 503; unauthenticated `find_contact_route` →
  `isError` with status 401.

With a preview Supabase that has migration 063 applied and entities
imported, the same calls return real public entities, stats reflect the
imported canonical counts, and signed-in contact/claim/correction calls
create queued/pending records visible in the admin review queue. Nothing
sends from any of these paths.

## Limitations (V1)

- Search reuses the existing public-projection scan (capped) and pure
  matching rules. A dedicated search index (Typesense/Meilisearch) remains
  the scale path; Postgres stays the source of truth.
- Similar-talent candidates come from bounded probe searches (entity type,
  first role, first genre, city; 100 each) scored deterministically. It is
  a comparable-entities aid, not an embedding model.
- No platform/handle filter until public platform identifiers are projected
  with a rights/source basis.
- Entity IDs are the existing Talent Index public IDs. If the workbook
  import adopts `APX-` IDs as `public_id`, the agent surface picks them up
  unchanged; the ID format is intentionally not hard-coded here.
- No API keys, pricing, or paid tiers in this change. Access is public
  reads plus signed-in queued writes, matching Patrick's free signed-in
  decision. Paid API/MCP packaging is a later pricing decision.
