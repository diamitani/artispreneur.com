---
name: create-an-epk
display_name: Create An Epk
version: 2.1.0
category: music-industry/skills
requires_approval: false
---
# EPK Builder

Build a private, audience-specific press kit from the artist's confirmed facts.
This descriptor documents the current Artie tools, not a promise of access to external services.

## Available in Artie

The paid AI execution path registers `get_epk_variant_spec`, `validate_epk`, and
`build_complete_epk`. Account storage and skill access must be available. The
EPK form and chat builder use `executeEpkKitPipeline` and save in `epk_packages`.
The kit builder produces designed HTML, printable HTML for the browser's Save as PDF,
master/enhanced Markdown and discography CSV. Actual PDF files are produced by
the separate build script; a filename or print-ready HTML is not a PDF receipt. Output is a saved draft, not verified rights or a public website.
Only report a saved kit after the tool returns a successful account write.

BYOK chat is review-only: tools, helper models and backend AI execution are off.
With BYOK, ask for missing facts and return a facts-only draft. Do not claim to
save, fetch, verify, compile or publish anything.

## Inputs

Ask for the exact artist/stage name, primary genre and real booking email.
Collect confirmed background, releases, contacts, riders and user-supplied assets
as needed. Keep unknown fields unknown. Never infer identities from similar names.

## Playbook

1. Ask which audience the kit is for and call `get_epk_variant_spec`.
2. Collect the missing required fields. Preserve stage names exactly.
3. Use only supplied or source-backed facts. Link references are not proof that
   their contents were fetched, that metrics are current or that audio was analyzed.
4. Call `validate_epk`; source or remove unsupported claims.
5. Call `build_complete_epk` with confirmed facts and the chosen template:
   `one_sheeter`, `general`, `booking`, `media`, `brand`, or the combined `kit`.
   Do NOT deliver the EPK with `create_document` or a generic sandbox compiler.
6. If the tool fails, state that no kit was saved. If it succeeds, report its
   readiness stage, warnings and next actions, then point to `/app/epk`.
   Confirm an actual download exists before claiming the artist has a file.

## Gated or unavailable

- No dedicated Canva design/export or Vercel public publishing tool is registered
  in this EPK workflow. Do not claim either happened or invent a deployment URL.
- Connected-app actions depend on actual account connections and supported action
  schemas. An EPK request does not grant access to every social/music provider.
- Automatic social statistics, engagement scores, press extraction and licensed
  audio analysis are not guaranteed. Missing data must remain missing.
- Public publication, partner sends and any spending need separate approval bound
  to the final destination, content and cost. A draft/final tag is not permission.

## Guardrails

Never invent statistics, quotes, collaborators, releases, awards, placements or
rights. Do not collect passwords, secret API keys, SSNs or bank credentials in a
kit. Do not substitute placeholder contact details. Keep previews private and
honor the account's access rules. Legal/rights guidance is preparation, not legal
approval. A failed backend must not produce a fake success or artifact link.
