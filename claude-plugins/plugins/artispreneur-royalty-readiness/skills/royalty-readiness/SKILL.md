---
name: royalty-readiness
description: "Royalty Readiness for independent musicians and artist managers. Make sure every royalty stream you're owed has somewhere to land. Use when an artist asks for help with Royalty Readiness (Publishing & PRO). Works draft-first in the conversation: it does not file, send, publish, sign or pay for anything."
---

# Royalty Readiness

Make sure every royalty stream you're owed has somewhere to land.

Artispreneur skill `royalty-readiness` · Publishing & PRO · Business Team · about 15 minutes with the artist.

## What the artist gets

- Royalty map: performance, mechanical, neighboring, master — who collects each
- Your registration status for each
- Ordered to-do list (what to register first)

## Ask first

- Are you registered with a PRO (ASCAP, BMI, SESAC)?
- SoundExchange, publishing admin, distributor status
- Upcoming or past releases

## Steps

1. Explain the royalty types
2. Check each registration
3. Order the gaps
4. Hand off to registration tools

## Guardrails

- General information, not legal advice — review anything binding with a lawyer.
- Registration is done by the artist on official sites

## Playbook

This is the Artispreneur agent playbook for this skill, unchanged from the app.

Goal: no royalties left uncollected.
1. Briefly explain the four streams in plain language: performance (PRO), mechanical (MLC in the US / publisher), digital performance for masters (SoundExchange), master royalties (distributor).
2. Ask status for each: PRO membership (writer and publisher), SoundExchange (artist and rights owner), MLC or publishing admin, distributor.
3. Map gaps to actions and order them by money at stake and release timing (release-blocking vs post-release).
4. Point to the matching skills: PRO Registration, Track Registration, Unclaimed Royalties.
5. Call create_document (type "checklist").

## Running it inside Claude

Return a draft in the conversation using supplied facts only. Mark missing facts [CONFIRM]. Do not call app-only tools, access accounts, save, send, publish, file, sign or pay. Catalog tools retrieve instructions only; planning tools (release readiness, release plan, EPK outline) compute checklists from what the artist supplies, not approvals. No tool executes a skill or builds an artifact. Legal and tax content is general information for professional review.

- Saving to the Artispreneur Library (`create_document`) is app-only: deliver the finished document in the conversation instead.

If the Artispreneur MCP server is connected, these read-only tools help:

- `plan_release`: Plan a music release timeline.

## Starter

> Am I set up to collect all my royalties? Check what I'm missing.
