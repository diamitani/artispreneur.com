# Artispreneur MCP server card (generic MCP clients)

Works with any client that speaks the Model Context Protocol over
Streamable HTTP: Cursor, Windsurf, Cline, and others. The server is read
only and needs no account.

Server URL: https://www.artispreneur.com/mcp

`server-card.json` in this folder is the machine readable card: transport,
URL, protocol versions the server accepts (copied from `lib/mcp/public.ts`),
and the five public tool names.

## Cursor

Add to `.cursor/mcp.json` in your project (or the global MCP settings):

```json
{
  "mcpServers": {
    "artispreneur": {
      "url": "https://www.artispreneur.com/mcp"
    }
  }
}
```

## Windsurf, Cline, and other clients

Use the same `mcpServers` entry in the client's MCP config file. Clients
that ask for a transport type want `streamable-http` (sometimes labelled
just `http`). Clients that only support stdio servers can bridge with any
standard stdio to HTTP MCP proxy pointed at the URL above; no Artispreneur
specific bridge exists or is needed.

## What you get

- `plan_release`: dated release checklist counted back from a release date, with lead-time warnings
- `find_skills`: search the public artist skills by a plain-language need
- `get_epk_outline`: EPK section order, required content and a fill-in scaffold for one audience
- `check_release_readiness`: six checkpoint release check with next actions
- `get_pricing`: current Artispreneur plans and prices
- `list_desks`: the public artist desks and starter prompts
- `list_skills`: allowlisted public artist skills, optionally by desk
- `get_skill`: one skill guide, instructions only, nothing executes
- `get_desk_prompt`: one desk starter prompt by index
- MCP prompts: every desk starter, for clients that show prompts as commands

## Limits

60 requests per minute per source address on the public server. No account
data, no writes, no external actions. Account tools live behind the
artist's own key on the account gateway and the router; see
https://www.artispreneur.com/resources
