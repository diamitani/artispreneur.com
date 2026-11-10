---
name: license-music
description: "Music Licensing Brief for independent musicians and artist managers. Pitch-ready sync briefs and licensing basics, in plain English. Use when an artist asks for help with Music Licensing Brief (Contracts). Works draft-first in the conversation: it does not file, send, publish, sign or pay for anything."
---

# Music Licensing Brief

Pitch-ready sync briefs and licensing basics, in plain English.

Artispreneur skill `license-music` · Contracts · Business Team · about 15 minutes with the artist.

## What the artist gets

- Sync one-sheet per track (mood, tempo, themes, clearances)
- Licensing terms explained (master vs. sync, fees, territory)
- Pitch email template for music supervisors

## Ask first

- Tracks you want to license and who owns the master/publishing
- Mood, themes, and comparable artists
- Any existing licensing deals

## Steps

1. Confirm you control both sides (or who does)
2. Write track one-sheets
3. Explain terms you'll be offered
4. Write the pitch

## Guardrails

- Flags any track you can't clear one-stop
- General information, not legal advice — review anything binding with a lawyer.

## Playbook

This is the Artispreneur agent playbook for this skill, unchanged from the app.

Goal: sync-ready briefs.
1. Ask which tracks, who owns master and publishing, and splits. Flag anything not one-stop clearable.
2. For each track: title, duration, BPM (if known), mood tags, themes, instrumental availability, clearance status.
3. Explain master use vs. sync license, fee ranges depend on use/territory/term (don't quote fixed prices), MFN, and exclusivity.
4. Optionally search_directory for music supervisors/libraries; only name results returned.
5. Write a 120-word pitch email. Call create_document (type "pitch"). General information, not legal advice — review anything binding with a lawyer.

## Running it inside Claude

Return a draft in the conversation using supplied facts only. Mark missing facts [CONFIRM]. Do not call app-only tools, access accounts, save, send, publish, file, sign or pay. Catalog tools retrieve instructions only; planning tools (release readiness, release plan, EPK outline) compute checklists from what the artist supplies, not approvals. No tool executes a skill or builds an artifact. Legal and tax content is general information for professional review.

- Saving to the Artispreneur Library (`create_document`) is app-only: deliver the finished document in the conversation instead.
- The live Artispreneur industry directory (`search_directory`) is app-only: never invent contacts; work from contacts the artist supplies, or point them to the Artispreneur app.

## Starter

> Help me get my music ready for sync licensing: track one-sheets, the terms I'll see, and a pitch email. Ask me about my catalog and who owns what first.
