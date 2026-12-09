# Artispreneur Harness Kit

One core, every surface. Every adapter in this folder points at the same
Artispreneur core:

- **Unified MCP server** (mixed auth): https://www.artispreneur.com/mcp
  (`app/mcp/route.ts` + `lib/mcp/unified.ts`). Public tools work with no
  account; signed-in tools use OAuth 2.1 (Supabase Auth) and return a
  per-tool OAuth challenge when called anonymously.
- **Sign-in-gated alias**: https://www.artispreneur.com/mcp/account (same
  tools and dispatch; answers HTTP 401 without a token, for clients that
  expect a fully protected server).
- **Royalties MCP**: https://www.artispreneur.com/mcp/royalties (signed in;
  the three royalties tools, also available on `/mcp`).
- **Legacy JSON tool gateway** (not MCP): `POST /api/mcp`
  (`app/api/mcp/route.ts` + `lib/mcp/registry.ts`): `search_directory`,
  `lookup_music_catalog`, `create_contract_document`.
- **OpenAI compatible router**: `POST /api/router/v1/chat/completions`
  (catalog at `GET /api/router/v1/models`, decisions in `lib/router-core.ts`).

Adapters translate; the core decides. No folder here implements a tool.
Tool names are pinned by `tests/mcp-unified.test.ts` (live `tools/list`),
`tests/mcp.test.ts` (public tools), `tests/mcp-executor.test.ts` (signed-in
executor contract), `tests/mcp-verify.test.ts` (live verification) and
`tests/router-v1.test.mts` (router catalog sync).

## Live tool contract (server version 1.3.0): 27 tools

| Group | Auth | Tools |
| --- | --- | --- |
| Public (10) | none, read-only | `get_pricing`, `check_release_readiness`, `list_desks`, `list_skills`, `get_skill`, `get_desk_prompt`, `plan_release`, `find_skills`, `get_epk_outline`, `royalty_projection_calculator` |
| Verification (2) | none, read-only | `verify_isrc_release` (live MusicBrainz ISRC/recording lookup + Apple Music catalog search), `validate_release_pack` (deterministic distributor readiness: ISRC/UPC format, splits = 100%, metadata, artwork, lead time, CSV) |
| Account (6) | OAuth | `whoami`, `search_directory`, `list_contacts`, `add_contact`, `list_catalog`, `list_deliverables` |
| Executor (7) | OAuth | `save_deliverable`, `upsert_catalog_track`, `build_epk`, `queue_action_draft`, `list_royalty_destinations`, `plan_royalty_registration`, `list_royalty_runs` |
| Render (2) | none, read-only | `render_release_checklist`, `render_epk_outline` (ChatGPT widgets) |

Contract rules, enforced in code and tests:

- Public and verification tools never save, send or touch an account.
- Writes are limited to the signed-in artist's own records: `add_contact`,
  `save_deliverable` (Library draft), `upsert_catalog_track` (rights stay
  `unverified`), `build_epk` (saved kit; EPK access rules and preview
  charges apply), `plan_royalty_registration` (a plan the artist confirms in
  the app; tax IDs and card numbers are refused).
- `queue_action_draft` only creates a **pending** `agent_actions` approval
  card on the artist's connected Gmail. It never sends. The artist reviews
  the exact recipient, subject and body at `/app/connections` and presses
  Approve; only then does it run (once, compare-and-set).
- Locked skills return `locked: true` with the unlock link and plans
  (All-Access $20/month, Pro $200/month) instead of a deliverable.
- Signed-in writes share a per-user rate limit (`mcp-writes`).
- What is verified live vs manual is explicit: MusicBrainz and Apple Music
  are checked live; PRO repertories (Songview), The MLC (needs
  `MLC_API_KEY`) and SoundExchange are returned as manual checks with links.

## Contents

| Folder | Surface | Status (source of truth: `lib/integrations.ts`) |
| --- | --- | --- |
| `claude/` | Claude connector + Claude plugins (`claude-plugins/`) | Connector listed in Claude's connector directory. Plugins built and validated. |
| `generic-mcp/` | Any MCP client (Cursor, Windsurf, Cline, Codex, ...) | Install today via the server card. |
| `chatgpt/` | ChatGPT app | Listed in ChatGPT (link in `lib/integrations.ts`); connect by URL in developer mode too. Tool changes may need an app resubmission. |
| `grok/` | Grok (xAI) | Install today by MCP URL. Marketplace manifest prepared; the site shows "Coming soon". Confirm submission status before changing that label. |

## Submissions are Patrick's tap

Publishing or resubmitting to the ChatGPT app directory, the Claude
directory, or the Grok marketplace is an external submission and happens
only on Patrick's explicit go.

## Smoke test (any adapter, 2 minutes)

1. Connect the adapter using its README.
2. Call `tools/list` on `/mcp`: expect the 27 tools above, each with
   `securitySchemes` (`noauth` or `oauth2`) and an `outputSchema`.
3. Call `get_skill` with slug `create-an-epk`: expect
   `execution: "instructions_only"`.
4. Call `verify_isrc_release` with `{"isrc": "USRC17607839"}`: expect a
   live MusicBrainz verdict plus `not_verified` manual checks.
5. Call `validate_release_pack` with one track whose splits total 90%:
   expect `status: "needs_fixes"` and a CSV.
6. Call `save_deliverable` without a token: expect an error result whose
   `_meta["mcp/www_authenticate"]` starts the OAuth flow (needs the Supabase
   OAuth server enabled; see `/.well-known/oauth-authorization-server`).
7. Router: a free plan key that requests a paid model from
   `POST /api/router/v1/chat/completions` must get a 403 with code
   `paid_model_requires_paid_plan`.
