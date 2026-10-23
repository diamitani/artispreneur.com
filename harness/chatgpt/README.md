# Artispreneur for ChatGPT

## Connect today (custom connector / developer mode)

1. In ChatGPT, open Settings, then Connectors.
2. Add a custom MCP server with this URL:

   https://www.artispreneur.com/mcp

3. The five public, read only tools appear: `check_release_readiness`,
   `list_desks`, `list_skills`, `get_skill`, `get_desk_prompt`.

The same server also answers the OAuth discovery and app challenge
endpoints the repo already ships under `app/.well-known/`, and a separate
ChatGPT connection key flow exists for account level tools (the `apk_`
connection key, issued and revoked in the app). Those account tools are the
existing core in `lib/gpt/` and `app/api/gpt/`; this folder adds no fork.

## Directory submission

A ChatGPT app directory listing is an external submission. Status: NOT
submitted. Submission is Patrick's tap, using the live MCP server above
plus the account key flow that already exists.
