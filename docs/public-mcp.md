# Artispreneur public MCP (read-only, server 1.2.1)

After this branch is deployed, `/mcp` on that deployment is a stateless, JSON-only Streamable HTTP endpoint. It exposes nine read-only tools and the desk starters as MCP prompts, all backed by the same source-controlled catalog used by the site:

- `get_pricing`: current subscription pricing. Free is $0 forever. All-Access is $20 per month, billed monthly. Pro is $200 per month, billed monthly, and includes everything in All-Access, plus 20x token capacity, priority processing and expanded allowances. Label is planned and waitlist only at $25 per seat per month, billed monthly, and is not available for purchase.
- `list_desks`: seven artist desks, titles and zero-based starter indices.
- `list_skills`: reviewed public shop skills, optionally filtered by desk.
- `get_skill`: inputs, steps, playbook and guardrails for one public skill.
- `get_desk_prompt`: the real artist starter text for a desk/index.
- `check_release_readiness`: six artist-supplied release checkpoints, evaluated against a fixed checklist.
- `plan_release`: dated release checklist counted back from `release_date` (optional `as_of`, default today UTC). Lead times come from the release playbook (distributor 2–4 weeks: recommended 28 days, minimum 14; Spotify editorial pitch at least 7 days before; first 30 days after). Undated steps stay undated rather than inventing dates. Flags `tight`/`at_risk` timelines.
- `find_skills`: ranks allowlisted public skills for a plain-language need (weighted keyword match over name, tagline, category/desk and deliverables, scaled by term rarity). Deterministic; no AI or embeddings.
- `get_epk_outline`: the in-app EPK variant spec (`lib/epk/variants.ts`, shared with the chat tools) for one audience, plus storyline beats, bio word targets, the material-claim list and a `[CONFIRM]` markdown scaffold.

Prompts: `prompts/list` and `prompts/get` expose every desk starter verbatim (name `<desk>-<starter-title-slug>`, for example `release-plan-my-next-release`), with the draft-only note appended.

Every tool also declares `annotations.title` (the same string as its `title`) for directory listings, plus an `outputSchema`, and successful results return matching `structuredContent` plus the same JSON as text. Invalid arguments return a tool execution error (`isError: true`) with field-level issues so the model can retry (MCP 2025-11-25); unknown tools and malformed requests remain JSON-RPC errors.

These tools retrieve instructions for ChatGPT to use in the conversation. They do not run the Artispreneur AI, make an EPK/PDF, charge credits, access profiles or directory contacts, read saved work, save, send or publish. App-only actions named inside playbooks are not connected here. Never claim they ran. Private label-workforce packs are excluded by design: an explicit public-shop slug allowlist, no agent/file loader, and no user-data imports. New public products need an allowlist review.

## Local check

`npx tsx --test tests/mcp.test.ts`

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
```

GET and DELETE intentionally return 405 (no persistent SSE or sessions). Initialization supports 2025-03-26, 2025-06-18 and 2025-11-25. Notifications are acknowledged with 202. Unknown tools/methods return JSON-RPC errors; invalid tool arguments and missing public skills return tool errors (`isError: true`), never mock content.

## ChatGPT trial

Use a deployed HTTPS endpoint, not localhost. If the preview is behind Vercel protection, it must be made reachable before an external MCP client can use it. In a ChatGPT account with custom MCP apps/developer mode available, add the deployment's `/mcp` as a new app, choose no authentication, then try: "List the Artispreneur desks. Retrieve the EPK skill and help me draft it using only the facts I give you." Current OpenAI help says Pro supports read/fetch MCPs in developer mode; full MCP support is available to Business and Enterprise/Edu on web, subject to workspace permissions. See https://help.openai.com/en/articles/12584461. This PR does not create an app-directory listing or guarantee account eligibility. First use must confirm the endpoint and nine tools connect in the actual ChatGPT account.

## Safety and follow-up

- No OAuth/personal-key auth in this v1. Private reads and paid execution are separate follow-up work.
- Origin validation, strict inputs, 16 KiB incremental body cap, no-store responses, and a bounded 60 requests/minute per-IP **per-instance** limiter. This limiter is not distributed: configure Vercel Firewall protection before wider public launch. No AI, DB, outbound fetch or spending occurs from these tools.
- The catalog is source-controlled product content, not a live account database. User-provided artist facts stay in the ChatGPT conversation, not this server.
- A separate MCP contract workflow checks this PR without changing existing CI. Baseline CI failures must still be fixed before merge; green MCP tests alone do not mean the full app is green.

Protocol references: https://modelcontextprotocol.io/specification/2025-06-18/basic/transports and https://modelcontextprotocol.io/specification/2025-06-18/server/tools
