# Artispreneur for Claude

Two ways in, same core. Both are live today; neither needs an Artispreneur
account for the public tools.

## Option 1: Claude custom connector (claude.ai and Claude Desktop)

1. Open Claude Settings, then Connectors.
2. Choose "Add custom connector".
3. Name: `Artispreneur`. Remote MCP server URL:

   https://www.artispreneur.com/mcp

4. Save. The five public tools appear: `check_release_readiness`,
   `list_desks`, `list_skills`, `get_skill`, `get_desk_prompt`.
   All are read only; the server holds no account data.

## Option 2: Claude Code

```bash
claude mcp add --transport http artispreneur https://www.artispreneur.com/mcp
```

## Option 3: Claude plugin package (this folder)

This folder is a Claude plugin package: `plugin.json` (the plugin manifest)
plus `.mcp.json` (the MCP server declaration the plugin bundles). Claude
plugins are distributed as marketplace packages; an artist installs the
plugin and gets the MCP server above with no manual URL step.

Manifest field notes (from the Claude plugin format as documented by
Anthropic): `name`, `version`, and `description` are the standard manifest
fields, `author.name` identifies the publisher, and a sibling `.mcp.json`
with an `mcpServers` map is the standard way a plugin ships MCP servers.
The `homepage`, `license`, and `keywords` fields are conventional manifest
metadata; verify them against the current plugin spec at submission time.

Status: package prepared, NOT submitted to any plugin marketplace.
Submission is Patrick's tap.

## Account tools

Signed in account tools (directory search with full results, your catalog,
contracts) live on the account gateway at
https://www.artispreneur.com/api/mcp and authenticate with the artist's
connection key or session. They are deliberately not part of this public
plugin.
