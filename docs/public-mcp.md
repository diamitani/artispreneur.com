# Artispreneur MCP: one unified endpoint

`https://www.artispreneur.com/mcp` is a stateless, JSON-only Streamable HTTP endpoint. One endpoint serves every tool: ten public read-only tools that need no sign-in, six account tools unlocked by OAuth sign-in, and two read-only render tools that show widgets. Mixed auth is per tool, not per endpoint: anonymous callers can use the public and render tools, and signing in unlocks the account tools on the same endpoint.

## Tools

### Public tools: no sign-in (`securitySchemes: [{type: "noauth"}]`)

- `get_pricing`: current subscription pricing. Free is $0 forever. All-Access is $20 per month, billed monthly. Pro is $200 per month, billed monthly, and includes everything in All-Access, plus 20x token capacity, priority processing and expanded allowances. Label is planned and waitlist only at $25 per seat per month, billed monthly, and is not available for purchase.
- `list_desks`: seven artist desks, titles and zero-based starter indices.
- `list_skills`: reviewed public shop skills, optionally filtered by desk.
- `get_skill`: inputs, steps, playbook and guardrails for one public skill.
- `get_desk_prompt`: the real artist starter text for a desk/index.
- `check_release_readiness`: six artist-supplied release checkpoints, evaluated against a fixed checklist.
- `plan_release`: dated release checklist counted back from `release_date` (optional `as_of`, default today UTC). Lead times come from the release playbook (distributor 2 to 4 weeks: recommended 28 days, minimum 14; Spotify editorial pitch at least 7 days before; first 30 days after). Undated steps stay undated rather than inventing dates. Flags `tight`/`at_risk` timelines.
- `find_skills`: ranks allowlisted public skills for a plain-language need (weighted keyword match over name, tagline, category/desk and deliverables, scaled by term rarity). Deterministic; no AI or embeddings.
- `get_epk_outline`: the in-app EPK variant spec (`lib/epk/variants.ts`, shared with the chat tools) for one audience (`general`, `booking`, `partnerships`, `festival`, `release_campaign`), plus storyline beats, bio word targets, the material-claim list and a `[CONFIRM]` markdown scaffold.

### Account tools: OAuth sign-in (`securitySchemes: [{type: "oauth2", scopes: ["openid", "email", "profile"]}]`)

- `whoami`: the signed-in artist's profile. Follows the standard profile contract: empty input object, `outputSchema` with required opaque stable `id` plus optional `name`, `email`, `nickname`, `additionalProperties: false`, and `_meta["openai/profile"]: true`. Returns exactly one profile.
- `search_directory`: search verified venues, press, radio, playlist curators and labels. Returns names, cities and contact fields the account can see.
- `list_contacts`: the artist's saved CRM contacts with role, stage and next follow-up.
- `add_contact`: the only write tool. Saves a contact to the artist's CRM. The tool description tells the model to ask the user before calling, and the host confirms the call. Purely additive: `readOnlyHint: false`, `destructiveHint: false`. Does not email anyone.
- `list_catalog`: the artist's tracks with ISRC, status, genre, key and BPM.
- `list_deliverables`: EPKs, bios, plans and other work saved in the artist's Vault, newest first.

All account tools read only the signed-in artist's own records and spend nothing. Account tools other than `add_contact` are read-only (`readOnlyHint: true`, `destructiveHint: false`, `openWorldHint: false`).

### Render tools: no sign-in, widgets (`securitySchemes: [{type: "noauth"}]`)

- `render_release_checklist`: accepts the same arguments as `check_release_readiness` and returns the same `structuredContent`, plus UI metadata that renders the release checklist widget. Read-only.
- `render_epk_outline`: accepts the same arguments as `get_epk_outline` and returns the same `structuredContent`, plus UI metadata that renders the EPK outline widget. Read-only.

Only the render tools carry `_meta.ui.resourceUri`. Data tools stay fully usable without any UI, so headless clients (Codex, no-UI clients) complete the same workflows by text alone.

Every tool declares explicit `annotations` (`readOnlyHint`, `destructiveHint`, `openWorldHint`), an `outputSchema` when it returns `structuredContent`, and `securitySchemes` both as a top-level tool field and in `_meta.securitySchemes`. Successful results return matching `structuredContent` plus the same JSON as text. Invalid arguments return a tool execution error (`isError: true`) with field-level issues so the model can retry (MCP 2025-11-25); unknown tools and malformed requests remain JSON-RPC errors.

Prompts: `prompts/list` and `prompts/get` expose every desk starter verbatim (name `<desk>-<starter-title-slug>`, for example `release-plan-my-next-release`), with the draft-only note appended.

## Auth: mixed, per tool

- The plugin package declares `auth.type: "mixed"` in `chatgpt-plugin/mcp.json`. `initialize` and `tools/list` need no auth. Each tool call is authorized by its own `securitySchemes`.
- Public and render tools run anonymously. Account tools need a valid OAuth 2.1 access token (authorization code + PKCE, S256), verified on every request (issuer, audience, expiration, scopes). Identity comes from the validated token (`sub`) on every request.
- When an account tool is called without a valid token, the handler returns an error result carrying `_meta["mcp/www_authenticate"]` with both `error` and `error_description`, so the client can surface the sign-in flow. Metadata alone does not trigger that UI.
- Protected-resource metadata covers `/mcp` with mixed semantics, so clients discover the authorization server for the account tools while anonymous public tools keep working.
- The server is stateless: it issues no `Mcp-Session-Id` and keeps no session-keyed state. Request correlation metadata is for logs only, never for auth.

## Widgets and resources

`resources/list` and `resources/read` serve two read-only widget resources:

- `ui://artispreneur/release-checklist/v1.html` (inline card)
- `ui://artispreneur/epk-outline/v1.html` (inline + fullscreen)

Both use MIME type `text/html;profile=mcp-app`, carry `_meta.ui.csp` with the exact domains they use and a unique `_meta.ui.domain`, and are fully self-contained: no external fetches and no CDN. Widgets render `structuredContent` snapshots and never store business data. Treat each resource URI as a cache key: publish a new URI for breaking HTML, JavaScript, or CSS changes. Widgets show no pricing.

## The account endpoint is retained

`/mcp/account` keeps working as a separate OAuth-only endpoint for Claude, Grok, Cursor, and other connectors that connect with OAuth. It delegates to the same unified handler logic as `/mcp`. New integrations should use the unified `/mcp` endpoint.

## Skills shipped in the plugin package

The ChatGPT plugin package ships two workflow skills under `chatgpt-plugin/skills/`: `release-checklist` and `epk-outline`. Each `SKILL.md` carries workflow sequencing, facts-only output rules, and stop/decline conditions. Skills never enforce anything: the server enforces auth, facts-only behavior, and the no-send rule. Skill changes need a new plugin ZIP and re-review, so skills stay stable and minimal.

## What these tools never do

Public tools do not access profiles or directory contacts, read saved work, save, send, publish, charge, or register anything. Account tools add nothing except `add_contact`, and nothing in the plugin sends email, publishes, charges cards, submits to a PRO or distributor, or releases music. App-only actions named inside playbooks are not connected here. Never claim they ran. Private label-workforce packs are excluded by design: an explicit public-shop slug allowlist, no agent/file loader, and no user-data imports. New public products need an allowlist review.

## Review and change notes

- Tool changes (new, changed, or deleted tools, descriptions, schemas, annotations, security schemes, `_meta` fields, UI resource references, CSP): deploy, and the listing picks them up through continuous review. Keep existing input schemas and each published UI resource URI working until the update passes; if a deployment breaks the live contract, roll back rather than waiting for review.
- Plugin metadata and skills changes need a new ZIP upload and a new review.
- An MCP origin (scheme, hostname, port) change needs a new plugin. An endpoint path change goes through the normal new-version flow.
- Backward-compatible widget content at the same resource URI needs a deploy only; clients may serve cached content for up to one hour.

## Local check

`npx tsx --test tests/mcp.test.ts`

`npx tsx --conditions=react-server --test tests/mcp-account.test.ts tests/mcp-unified.test.ts`

`npm run dev`, then set `ENDPOINT=http://localhost:3000/mcp`:

```sh
curl "$ENDPOINT" -H 'Content-Type: application/json' -H 'Accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"manual-test","version":"1"}}}'
curl "$ENDPOINT" -H 'Content-Type: application/json' -H 'Accept: application/json, text/event-stream' -H 'MCP-Protocol-Version: 2025-06-18' \
  -d '{"jsonrpc":"2.0","id":2,"method":"tools/list"}'
curl "$ENDPOINT" -H 'Content-Type: application/json' -H 'Accept: application/json, text/event-stream' -H 'MCP-Protocol-Version: 2025-06-18' \
  -d '{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"get_skill","arguments":{"slug":"create-an-epk"}}}'
curl "$ENDPOINT" -H 'Content-Type: application/json' -H 'Accept: application/json, text/event-stream' -H 'MCP-Protocol-Version: 2025-06-18' \
  -d '{"jsonrpc":"2.0","id":4,"method":"tools/call","params":{"name":"get_pricing","arguments":{}}}'
curl "$ENDPOINT" -H 'Content-Type: application/json' -H 'Accept: application/json, text/event-stream' -H 'MCP-Protocol-Version: 2025-06-18' \
  -d '{"jsonrpc":"2.0","id":5,"method":"tools/call","params":{"name":"whoami","arguments":{}}}'
```

The `whoami` call without a bearer token returns the auth-challenge error result; with a valid token it returns the signed-in profile.

GET and DELETE intentionally return 405 (no persistent SSE or sessions). Initialization supports 2025-03-26, 2025-06-18 and 2025-11-25. Notifications are acknowledged with 202. Unknown tools/methods return JSON-RPC errors; invalid tool arguments and missing public skills return tool errors (`isError: true`), never mock content.

## ChatGPT trial

Use a deployed HTTPS endpoint, not localhost. If the preview is behind Vercel protection, it must be made reachable before an external MCP client can use it. In a ChatGPT account with custom MCP apps/developer mode available, add the deployment's `/mcp` as a new app with mixed authentication: public tools work with no sign-in, and signing in with OAuth unlocks the account tools. Then try: "List the Artispreneur desks. Retrieve the EPK skill and help me draft it using only the facts I give you." Current OpenAI help says Pro supports read/fetch MCPs in developer mode; full MCP support is available to Business and Enterprise/Edu on web, subject to workspace permissions. See https://help.openai.com/en/articles/12584461. This does not create an app-directory listing or guarantee account eligibility. First use must confirm the endpoint and tools connect in the actual ChatGPT account.

## Safety and follow-up

- OAuth 2.1 (authorization code + PKCE) protects the account tools; public and render tools need no auth. Private reads stay inside the signed-in artist's own records.
- Origin validation, strict inputs, 16 KiB incremental body cap, no-store responses, and a bounded 60 requests/minute per-IP **per-instance** limiter. This limiter is not distributed: configure Vercel Firewall protection before wider public launch. No AI or spending occurs from these tools. Public and render tools use no database or outbound fetch; account tools read the signed-in artist's own records.
- The catalog is source-controlled product content, not a live account database. User-provided artist facts stay in the ChatGPT conversation, not this server, except for contacts the artist confirms through `add_contact`.
- A separate MCP contract workflow checks MCP changes without changing existing CI. Baseline CI failures must still be fixed before merge; green MCP tests alone do not mean the full app is green.

Protocol references: https://modelcontextprotocol.io/specification/2025-06-18/basic/transports and https://modelcontextprotocol.io/specification/2025-06-18/server/tools

## Royalty scenario calculator

`royalty_projection_calculator` computes one to twelve monthly projections from four distinct rights streams (master, mechanical, performance, soundexchange). Each requires artist-supplied monthly eligible uses, USD per use, and share percent. Supply monthlyGrowthPercent (-100 to100) and months (1 to12). No benchmark rates, registry lookup, entitlement claim or persistence. Month1 is the baseline. All results carry formula and limits. The interactive version is `/royalty-calculator`. Canonical PRO playbook aliases resolve through get_skill and remain instructions-only, not filings.
