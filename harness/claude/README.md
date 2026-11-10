# Artispreneur for Claude

Three ways in. All use the free, public, read-only MCP server at
`https://www.artispreneur.com/mcp` (Streamable HTTP, no sign-in). It has
nine read-only tools: `get_pricing`, `check_release_readiness`,
`list_desks`, `list_skills`, `get_skill`, `get_desk_prompt`,
`plan_release`, `find_skills` and `get_epk_outline`, plus the desk starter
prompts. Nothing it does saves, sends, publishes, files or pays.

## Option 1: Claude connector (claude.ai and Claude Desktop)

Artispreneur is listed in Claude's connector directory. To add it by hand on
a paid plan: Customize (or Settings) > Connectors > Add custom connector,
name `Artispreneur`, URL `https://www.artispreneur.com/mcp`. No OAuth or API
key is needed.

## Option 2: Claude plugin (skills + desk agents + the MCP server)

The plugin lives at [`plugins/artispreneur/`](../../plugins/artispreneur/)
and the marketplace file at
[`.claude-plugin/marketplace.json`](../../.claude-plugin/marketplace.json).
It contains every public Artispreneur skill (48, one `SKILL.md` each), the
seven desks as Claude Code subagents (Home Base, Business, Press, Release,
Booking, Content, Outreach), and `.mcp.json` pointing at the public server.

Claude Code:

```bash
claude plugin marketplace add diamitani/artispreneur.com --sparse .claude-plugin plugins
claude plugin install artispreneur@artispreneur
```

The `--sparse` flag checks out only the plugin, not the whole website
repository. Without it the add still works but clones everything.

This repository is private, so the marketplace commands work only for
accounts with access to it. Public installs need the plugin folder and
marketplace file in a public repository (see Directory submission).

One session from a local checkout: `claude --plugin-dir ./plugins/artispreneur`.

claude.ai / Claude Desktop: Customize > Plugins > Add > Upload plugin with a
zip of `plugins/artispreneur/`. Skills and the connector load in chat;
agents load only in Claude Code and Cowork.

The folder is generated. Do not hand-edit it: change the catalog
(`lib/mcp/public.ts` PUBLIC_SKILL_SLUGS, `lib/skills/catalog.ts`,
`lib/desks/config.ts`), bump `CLAUDE_PLUGIN_VERSION` in
`lib/export/claude-plugin.ts`, then run:

```bash
npm run claude-plugin:build
npx tsx scripts/build-claude-plugin.ts --check   # CI-style drift check
claude plugin validate --strict ./plugins/artispreneur
claude plugin validate --strict .
```

`tests/claude-plugin.test.ts` (part of `npm test`) fails when the committed
files drift from the catalog.

Status: the plugin is NOT submitted to Anthropic's plugin directory. See
"Directory submission" below.

## Option 2b: individual plugins (one per skill, one per desk)

So each skill and desk is its own searchable listing, the same marketplace
also lists 55 single-purpose plugins generated from the same catalog:

- `artispreneur-<skill-slug>` (48), for example `artispreneur-create-llc`:
  one skill.
- `artispreneur-<desk>` (7): `artispreneur-home-base`,
  `artispreneur-business-team`, `artispreneur-press-team`,
  `artispreneur-release-team`, `artispreneur-booking-team`,
  `artispreneur-content-team`, `artispreneur-outreach-team`: the desk as a
  subagent plus a `<desk>-desk` skill for claude.ai chat (which ignores
  agents).

Each has its own `plugin.json` (displayName, description, keywords), README,
LICENSE, icon and `.mcp.json`, and a marketplace entry with category, tags and
keywords. Install one the same way:

```bash
claude plugin install artispreneur-create-llc@artispreneur
```

`tests/claude-plugins-individual.test.ts` covers them. Anthropic's directory
takes one submission per plugin folder and at most 10 submissions per
organization per 24 hours, so listing all 56 takes at least six days.

## Option 3: Claude Code, MCP server only

```bash
claude mcp add --transport http artispreneur https://www.artispreneur.com/mcp
```

## Directory submission (not done; needs Patrick)

Anthropic's plugin directory takes submissions at
https://claude.ai/directory/manage > Submit new > Plugin bundle, from a
GitHub repository (docs: https://claude.com/docs/plugins/submit and
https://claude.com/docs/plugins/pre-submission-checklist). Requirements that
matter here:

- A paid claude.ai plan, with GitHub connected to claude.ai and push access
  to the repository.
- The repository must be public before the listing goes live (it can be
  private while validating, with the Claude GitHub App installed).
- The repository must be under 50 MiB as GitHub archives it, under 256 MiB
  unpacked, and under 10,000 files. This website repository is far larger,
  so the directory will refuse to validate it ("Repository too large to
  validate"). Submit from a small dedicated repository that holds only
  `plugins/artispreneur/` (and optionally the marketplace file).
- README of at least 40 words and a license (both present), and the four
  data-handling answers and compliance acknowledgements, which only the
  account owner can give.

## Account tools

Signed-in account tools are on a separate OAuth server at
`https://www.artispreneur.com/mcp/account`. They are deliberately not part of
the public plugin or connector.
