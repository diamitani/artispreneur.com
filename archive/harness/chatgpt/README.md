# Artispreneur for ChatGPT

## Connect today (custom connector / developer mode)

1. In ChatGPT, open Settings, then Connectors.
2. Add a custom MCP server with this URL:

   https://www.artispreneur.com/mcp

3. The 27 tools from `harness/README.md` appear. Public and verification
   tools work right away; account and executor tools prompt the OAuth link.

The same server also answers the OAuth discovery and app challenge
endpoints the repo already ships under `app/.well-known/`, and a separate
ChatGPT connection key flow exists for account level tools (the `apk_`
connection key, issued and revoked in the app). Those account tools are the
existing core in `lib/gpt/` and `app/api/gpt/`; this folder adds no fork.

## Directory listing

The site lists Artispreneur as live in ChatGPT (`lib/integrations.ts`,
`CHATGPT_PLUGIN_URL`). New tools on the server may need an app
resubmission before they show in the listed app; any resubmission is
Patrick's tap.
