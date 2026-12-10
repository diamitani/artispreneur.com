# Artispreneur for Grok (xAI)

## Supported today: connect the MCP server directly

Where Grok offers MCP or custom tool connections, add the Artispreneur
public server:

- URL: https://www.artispreneur.com/mcp
- Transport: Streamable HTTP
- Auth: none (public, read only tools)

That gives Grok the same five public tools every other harness gets:
`check_release_readiness`, `list_desks`, `list_skills`, `get_skill`,
`get_desk_prompt`.

## Marketplace manifest (prepared, NOT submitted)

`artispreneur-grok-plugin.json` in this folder packages the same server
reference as a plugin manifest draft.

Honesty note on the shape: the Grok marketplace manifest format was NOT
verified against a live submission flow when this was written. The fields
that mirror the MCP server itself (`mcpServer.url`, `transport`,
`serverInfo`, `tools`, protocol behavior) are grounded in the running
Artispreneur server (`lib/mcp/public.ts`). The marketplace wrapper fields
(`name`, `version`, `description`, `capabilities`) are best effort and are
labelled UNVERIFIED inside the manifest itself. Verify the whole file
against the current Grok marketplace requirements before submitting.

Status: NOT submitted. Marketplace submission is Patrick's tap.
