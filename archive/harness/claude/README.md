# Artispreneur for Claude

Three ways in. The public connector and plugins need no Artispreneur account.

## Option 1: Claude connector (claude.ai, Claude Desktop, Cowork)

Artispreneur's public MCP server is listed in Claude's connector directory.
To add it by URL instead: Settings > Connectors > Add custom connector, name
`Artispreneur`, URL:

    https://www.artispreneur.com/mcp

No sign-in needed for the 12 public tools (pricing, release readiness and
planning, skills, desk prompts, EPK outlines, royalty projections, live ISRC
verification and distributor readiness checks). Signing in with OAuth on the
same URL unlocks the artist's directory, CRM, catalog and Library, plus
approval-gated writes (save to Library, catalog updates, EPK builds,
royalties plans, outreach emails queued for the artist's Approve). Nothing is
sent, published, filed or paid by a tool. Full contract: `harness/README.md`.

## Option 2: Claude Code

```bash
claude mcp add --transport http artispreneur https://www.artispreneur.com/mcp
```

## Option 3: Claude plugins (skills and desk agents)

`claude-plugins/` at the repo root holds generated Claude plugins, and
`.claude-plugin/marketplace.json` (repo root) is the marketplace catalog
`artispreneur`:

- `artispreneur`: the bundle. All 48 public skills, all 7 desks as agents and
  as `<desk>-desk` skills (claude.ai chat ignores agents), and the public MCP
  server.
- `artispreneur-<skill-slug>`: one plugin per skill, for example
  `artispreneur-create-llc`.
- `artispreneur-<desk>`: one plugin per desk, for example
  `artispreneur-business-team`.

```
/plugin marketplace add diamitani/artispreneur.com
/plugin install artispreneur@artispreneur
/plugin install artispreneur-create-llc@artispreneur
```

That works only for people who can clone this repository (it is private).
`claude-plugins/` is self-contained, with its own
`.claude-plugin/marketplace.json`, so it can be pushed as the root of a
public repository for public installs and for Anthropic's plugin directory.

Regenerate after any skill or desk change, never hand-edit:

```bash
npm run claude-plugins:build    # writes claude-plugins/ and .claude-plugin/
claude plugin validate --strict claude-plugins/plugins/artispreneur
```

`tests/claude-plugins.test.ts` fails when the committed files drift from
`lib/skills/catalog.ts`, `lib/desks/config.ts` or `lib/mcp/public.ts`.

Status: plugins built and validated, NOT submitted to any directory.
Submission is Patrick's tap.

## Account tools

Signed-in account tools (the artist's directory searches, CRM contacts,
catalog and saved work) live on the separate account server at
https://www.artispreneur.com/mcp/account and sign in with OAuth. They are
deliberately not part of the public connector or the plugins.
