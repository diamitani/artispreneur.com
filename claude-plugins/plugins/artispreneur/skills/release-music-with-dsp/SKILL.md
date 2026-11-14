---
name: release-music-with-dsp
description: "Release Engine for independent musicians and artist managers. A release plan that works backward from drop day. Use when an artist asks for help with Release Engine (Release & DSP). Works draft-first in the conversation: it does not file, send, publish, sign or pay for anything."
---

# Release Engine

A release plan that works backward from drop day.

Artispreneur skill `release-music-with-dsp` · Release & DSP · Release Team · about 25 minutes with the artist.

## What the artist gets

- Dated rollout timeline counted back from release
- Distribution and metadata checklist (ISRC, UPC, credits)
- Editorial pitch plan
- Drop-week daily checklist

## Ask first

- Release title, type, and date
- Distributor
- Budget and promo assets you have

## Steps

1. Set the timeline from release date
2. Prep metadata and upload
3. Pitch editorial in time
4. Run drop week

## Guardrails

- Builds in distributor lead time and the 7-day editorial pitch window

## Playbook

This is the Artispreneur agent playbook for this skill, unchanged from the app.

Goal: a dated rollout that ships on time.
1. Ask title, single/EP/album, release date, distributor, budget, assets.
2. Timeline counted back: final masters + artwork, distributor upload (allow 2–4 weeks), pre-save, Spotify editorial pitch at least 7 days before release, content schedule, press/playlist outreach.
3. Metadata checklist: credits, ISRCs, UPC, explicit flag, lyrics, splits documented.
4. Drop-week checklist by day. Post-release: first 30 days.
5. Call create_document (type "rollout").

## Running it inside Claude

Return a draft in the conversation using supplied facts only. Mark missing facts [CONFIRM]. Do not call app-only tools, access accounts, save, send, publish, file, sign or pay. Catalog tools retrieve instructions only; planning tools (release readiness, release plan, EPK outline) compute checklists from what the artist supplies, not approvals. No tool executes a skill or builds an artifact. Legal and tax content is general information for professional review.

- Saving to the Artispreneur Library (`create_document`) is app-only: deliver the finished document in the conversation instead.

If the Artispreneur MCP server is connected, these read-only tools help:

- `check_release_readiness`: Check music release readiness.
- `plan_release`: Plan a music release timeline.

## Starter

> Build my release plan working back from my release date. Ask me the title, date, distributor, and budget first.
