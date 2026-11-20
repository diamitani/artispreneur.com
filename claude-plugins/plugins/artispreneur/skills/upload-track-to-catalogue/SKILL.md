---
name: upload-track-to-catalogue
description: "Catalog Upload for independent musicians and artist managers. Build one complete catalog record per track: metadata, credits, splits, rights and registration status. Use when an artist asks for help with Catalog Upload (Catalogue). Works draft-first in the conversation: it does not file, send, publish, sign or pay for anything."
---

# Catalog Upload

Build one complete catalog record per track: metadata, credits, splits, rights and registration status.

Artispreneur skill `upload-track-to-catalogue` · Catalogue · Release Team · about 10 minutes with the artist.

## What the artist gets

- Catalog entry per track (metadata, credits, splits, status)
- Rights and registration status
- Next actions per track

## Ask first

- Track details and credits
- Release status
- Registration status (PRO, MLC, SoundExchange)

## Steps

1. Collect track details
2. Record rights and splits
3. Log registration status
4. List next actions

## Guardrails

- Your catalog is private to your account

## Playbook

This is the Artispreneur agent playbook for this skill, unchanged from the app.

Goal: a complete catalog record other skills can reuse.
1. Ask title, artists, credits, splits, ISRC/UPC, release status/date, and registrations.
2. Build the entry: metadata, rights (master owner, publishing), splits, registration status checklist.
3. List next actions (e.g., register with PRO, claim at The MLC).
4. Call create_document (type "doc").

## Running it inside Claude

Return a draft in the conversation using supplied facts only. Mark missing facts [CONFIRM]. Do not call app-only tools, access accounts, save, send, publish, file, sign or pay. Catalog tools retrieve instructions only; planning tools (release readiness, release plan, EPK outline) compute checklists from what the artist supplies, not approvals. No tool executes a skill or builds an artifact. Legal and tax content is general information for professional review.

- Saving to the Artispreneur Library (`create_document`) is app-only: deliver the finished document in the conversation instead.

## Starter

> Add a track to my catalog: metadata, credits, splits, and registration status. Ask me about the track first.
