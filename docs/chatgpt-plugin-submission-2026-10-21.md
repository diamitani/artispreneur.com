# ChatGPT plugin directory submission runbook (October 21, 2026)

Supersedes the October 7 checklist in `docs/chatgpt-app-release.md` for the
submission flow itself. OpenAI has consolidated app/MCP submission into the
plugin directory flow. Requirements below were re-verified against
https://developers.openai.com/plugins/deploy/submission,
https://developers.openai.com/plugins/plugin-guidelines, and
https://developers.openai.com/plugins/deploy/submission-errors on 2026-10-21.
Recheck before submitting; these change.

## What ships in this PR

- `chatgpt-plugin/` — the uploadable plugin package: `plugin.json` (Agent
  Plugins format with listing metadata, five positive and three negative test
  cases, release notes), `mcp.json` (streamable HTTP server pointing at the
  live `https://www.artispreneur.com/mcp`), and brand SVG icons.
- `app/(marketing)/support/page.tsx` — a real support page; the submission
  requires a support URL and none existed.
- `app/.well-known/openai-apps-challenge/route.ts` — serves the
  domain-verification token from the `OPENAI_APPS_CHALLENGE_TOKEN` env var
  (404 until set).
- `app/(marketing)/legal/privacy/page.tsx` — adds a ChatGPT plugin (MCP)
  section covering anonymous requests, the six checklist statuses, public
  catalog tools, hosting logs, and the no-credentials rule. The October 7
  checklist flagged the old policy as not specific enough for MCP.

## Already true (verified 2026-10-21)

- The live endpoint answers MCP `initialize` (server `artispreneur-public`
  1.1.0) and `tools/list`, and all five tools were called successfully:
  `check_release_readiness`, `list_desks`, `list_skills`, `get_skill`,
  `get_desk_prompt`.
- Every tool declares explicit annotations: `readOnlyHint: true`,
  `destructiveHint: false`, `openWorldHint: false`, plus `idempotentHint:
  true` and `noauth` security schemes.
- Privacy (https://www.artispreneur.com/legal/privacy) and terms
  (https://www.artispreneur.com/legal/terms) return 200.
- Unknown tools return a JSON-RPC invalid-params error.

## Steps only the owner can do, in order

1. **Verify your developer identity** in the OpenAI Platform Dashboard
   (organization settings). Individual verification publishes under your
   name; business verification publishes under the company. The manifest
   currently says `developerName: "Patrick Diamitani"` — change it if you
   verify as a business. Organization owners can submit; others need the
   Apps Management Write role.
2. **Deploy this PR** to production (Vercel), then confirm
   https://www.artispreneur.com/support returns 200.
3. **Upload the package**: zip the CONTENTS of `chatgpt-plugin/` (plugin.json,
   mcp.json, assets/ at the zip root) and upload at
   https://platform.openai.com/plugins → Upload new or existing plugin.
   Fix any automated findings it reports.
4. **Connect the MCP server** under MCPs → Connect. The portal shows a
   domain-verification token. Set it as `OPENAI_APPS_CHALLENGE_TOKEN` in the
   Vercel project env, redeploy, then finish connecting. The portal verifies
   https://www.artispreneur.com/.well-known/openai-apps-challenge returns the
   exact token as plain text.
5. **Wait for the tool scan** and resolve any findings (Rescan after fixes).
6. **Record the demo video** (required before review): a short screen
   recording of the app working in ChatGPT on desktop, covering the main
   tools. Script below. Host it somewhere reviewer-accessible (unlisted
   YouTube or a public Drive link both work) and paste the URL into Review
   details. This is the one required material not in the package.
7. **Submit for review** and complete the policy attestations. Reviewer
   credentials are not needed: the server is no-auth.

## Demo video script (2 minutes)

1. In ChatGPT with the app connected (developer mode before listing), say:
   "My master, artwork, metadata, rights, distribution and promotion are all
   ready. Check my release readiness." Show the 6/6 checklist and the
   self-reported limitation.
2. Say: "Everything is ready except my sample rights are missing." Show the
   rights next step.
3. Say: "What desks does Artispreneur have?" Show the seven desks.
4. Say: "Get the EPK skill and help me draft my EPK." Show the playbook and a
   short draft with a [CONFIRM] marker.

## Decisions baked into the package (change before upload if you disagree)

- displayName "Artispreneur", shortDescription "Artist business toolkit",
  category "Business & Operations".
- Support contact: pat@artispreneur.com (same mailbox used for the earlier
  Sign-in-with-ChatGPT request). The support page uses it too.
- Brand colors from the site stylesheet: #c0272d light, #f5c100 dark.
- Icons: gold "A" on charcoal (light) and charcoal "A" on gold (dark),
  matching the Instagram brand mark.
- No screenshots (the app has no custom UI; screenshots are only for UI apps).
- No commerce declaration: all tools are free and read-only.
- No skills bundled and no onboarding skill; the package is MCP-only. Note:
  an MCP server must be in the initial ZIP — it is — because adding one to an
  existing skills-only plugin is not currently supported.

## After publication

OpenAI scans the hosted MCP server daily; eligible tool updates go live after
automated checks, no new ZIP needed. Metadata or skill changes need a new ZIP
upload. Keep the currently approved tool schemas working until updates are
live.
