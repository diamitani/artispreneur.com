# Artispreneur Harness Kit (Phase B v1)

One core, every surface. Every adapter in this folder points at the same
Artispreneur core:

- Public MCP server (read only, no account): https://www.artispreneur.com/mcp
  (implemented in `app/mcp/route.ts` + `lib/mcp/public.ts`)
- Account MCP gateway: https://www.artispreneur.com/api/mcp
  (implemented in `app/api/mcp/route.ts` + `lib/mcp/registry.ts`)
- OpenAI compatible router: `POST /api/router/v1/chat/completions`
  (catalog at `GET /api/router/v1/models`, decisions in `lib/router-core.ts`)

Adapters translate; the core decides. No folder here implements a tool.
Tool names in every manifest are copied from the core surfaces and are
checked by `tests/router-v1.test.mts` (catalog sync) and `tests/mcp.test.ts`
(public tool surface).

## Contents

| Folder | Surface | Status |
| --- | --- | --- |
| `claude/` | Claude connector + Claude plugin (48 skills, 7 desk agents, MCP) at `plugins/artispreneur/` | Connector published in Claude's directory. Plugin installable from this repo's marketplace; not submitted to Anthropic's plugin directory. |
| `generic-mcp/` | Any MCP client (Cursor, Windsurf, Cline, ...) | Install today via the server card snippets. |
| `grok/` | Grok (xAI) | Install today via the MCP URL where Grok offers MCP connections. Marketplace manifest prepared, NOT submitted, shape partially unverified (see its README). |
| `chatgpt/` | ChatGPT custom connector / Apps surface | Install today via the MCP URL. Store submission is a separate, owner approved step. |

## Submissions are Patrick's tap

Nothing in this kit has been submitted anywhere. Publishing to the ChatGPT
app directory, the Claude plugin directory, or the Grok marketplace is an
external submission and happens only on Patrick's explicit go. This kit is
the prepared package plus install docs, so that tap is a review, not a
rebuild.

## Smoke test (any adapter, 2 minutes)

1. Connect the adapter using its README.
2. Call `tools/list`: expect exactly 5 public tools:
   `check_release_readiness`, `list_desks`, `list_skills`, `get_skill`,
   `get_desk_prompt` (all read only).
3. Call `get_skill` with slug `create-an-epk`: expect instructions marked
   `execution: "instructions_only"`.
4. Call `list_skills` with no filter: expect only allowlisted public slugs.
5. Router: `GET /api/router/v1/models` returns the catalog; a free plan key
   that requests a paid model from `POST /api/router/v1/chat/completions`
   must get a 403 with code `paid_model_requires_paid_plan`.
