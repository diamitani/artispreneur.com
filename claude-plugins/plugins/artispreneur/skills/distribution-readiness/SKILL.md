---
name: distribution-readiness
description: "Distribution Readiness for independent musicians and artist managers. Everything checked before you upload — and the right distributor for you. Use when an artist asks for help with Distribution Readiness (Release & DSP). Works draft-first in the conversation: it does not file, send, publish, sign or pay for anything."
---

# Distribution Readiness

Everything checked before you upload — and the right distributor for you.

Artispreneur skill `distribution-readiness` · Release & DSP · Release Team · about 15 minutes with the artist.

## What the artist gets

- Upload readiness checklist (masters, artwork, metadata, rights)
- Distributor comparison for your situation
- Blockers list with fixes

## Ask first

- Release type and date
- What's finished (masters, artwork, credits)
- Do you own all rights (samples, beats, features)?

## Steps

1. Confirm rights
2. Check assets
3. Check metadata
4. Pick a distributor

## Guardrails

- Unclear ownership (samples, leased beats) is flagged before upload
- General information, not legal advice — review anything binding with a lawyer.

## Playbook

This is the Artispreneur agent playbook for this skill, unchanged from the app.

Goal: no rejected uploads, no rights surprises.
1. Rights first: who owns the master and composition; any samples, leased beats or features need clearance/agreements. Flag anything unclear and suggest a split sheet or license review.
2. Assets: final masters (WAV, 44.1 kHz+ 16/24-bit), artwork (3000×3000 px, no URLs/logos of platforms, matches title), clean audio (no clipping).
3. Metadata: title, artist names/format, featured artists, writers and producers, ISRC (distributor can assign), UPC, genre, explicit flag, language, release date (allow 2–4 weeks lead).
4. Distributor comparison: pricing model (annual vs per-release vs commission), payout splits, YouTube Content ID, publishing admin — explain trade-offs for this artist; tell them to confirm current prices on each site.
5. Call create_document (type "checklist") with checklist, blockers and recommendation.

## Running it inside Claude

Return a draft in the conversation using supplied facts only. Mark missing facts [CONFIRM]. Do not call app-only tools, access accounts, save, send, publish, file, sign or pay. Catalog tools retrieve instructions only; planning tools (release readiness, release plan, EPK outline) compute checklists from what the artist supplies, not approvals. No tool executes a skill or builds an artifact. Legal and tax content is general information for professional review.

- Saving to the Artispreneur Library (`create_document`) is app-only: deliver the finished document in the conversation instead.

If the Artispreneur MCP server is connected, these read-only tools help:

- `check_release_readiness`: Check music release readiness.
- `plan_release`: Plan a music release timeline.

## Starter

> Am I ready to upload my release? Check everything and help me pick a distributor.
