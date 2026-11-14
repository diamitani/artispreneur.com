---
name: register-tracks-with-pro
description: "Track Registration for independent musicians and artist managers. Register every song so royalties can actually find you. Use when an artist asks for help with Track Registration (Publishing & PRO). Works draft-first in the conversation: it does not file, send, publish, sign or pay for anything."
---

# Track Registration

Register every song so royalties can actually find you.

Artispreneur skill `register-tracks-with-pro` · Publishing & PRO · Release Team · about 15 minutes with the artist.

## What the artist gets

- Work registration sheet per song
- Split and IPI verification
- Registration walkthrough for your PRO

## Ask first

- Song titles, writers, and splits
- Each writer's PRO and IPI (if known)
- Release info (ISRC, release date)

## Steps

1. Collect song data
2. Verify splits total 100%
3. Walk the registration
4. Track confirmations

## Guardrails

- Won't register splits that don't total 100%

## Playbook

This is the Artispreneur agent playbook for this skill, unchanged from the app.

Goal: every song registered correctly.
1. Ask for each work: title, alternate titles, writers + roles + splits, each writer's PRO/IPI, publisher, ISRC/release date.
2. Verify writer splits total 100% per song; resolve before continuing (point to create-split-sheet-agreement if undocumented).
3. Walk the PRO's work registration form step by step; they submit.
4. Build a registration tracker (song, date submitted, work ID, status).
5. Call create_document (type "checklist").

## Running it inside Claude

Return a draft in the conversation using supplied facts only. Mark missing facts [CONFIRM]. Do not call app-only tools, access accounts, save, send, publish, file, sign or pay. Catalog tools retrieve instructions only; planning tools (release readiness, release plan, EPK outline) compute checklists from what the artist supplies, not approvals. No tool executes a skill or builds an artifact. Legal and tax content is general information for professional review.

- Saving to the Artispreneur Library (`create_document`) is app-only: deliver the finished document in the conversation instead.

If the Artispreneur MCP server is connected, these read-only tools help:

- `plan_release`: Plan a music release timeline.

## Starter

> Help me register my songs with my PRO. Ask me for each song's title, writers, and splits first.
