---
name: claim-tracks-with-pro
description: "Unclaimed Royalties for independent musicians and artist managers. Find and claim royalties already owed to you. Use when an artist asks for help with Unclaimed Royalties (Publishing & PRO). Works draft-first in the conversation: it does not file, send, publish, sign or pay for anything."
---

# Unclaimed Royalties

Find and claim royalties already owed to you.

Artispreneur skill `claim-tracks-with-pro` · Publishing & PRO · Release Team · about 20 minutes with the artist.

## What the artist gets

- Search plan across PRO, The MLC, and SoundExchange
- Claim checklist per missing work
- Dispute/correction message templates

## Ask first

- Your catalog (titles, writers, ISRCs)
- Your PRO and registrations
- Any statements showing gaps

## Steps

1. Search each database
2. Match missing or wrong entries
3. File claims and corrections
4. Track outcomes

## Guardrails

- Only claims what you actually own or co-own

## Playbook

This is the Artispreneur agent playbook for this skill, unchanged from the app.

Goal: unclaimed money found and claimed.
1. Ask for catalog details and current registrations (PRO, The MLC, SoundExchange, publisher/admin).
2. Search plan: PRO repertoire search, The MLC portal (US mechanicals), SoundExchange (digital performance of recordings), YouTube Content ID.
3. For each gap: what's missing, where to claim, what documentation to have (split sheets, ISRCs).
4. Correction/dispute email templates. Tracker for claim status.
5. Only claim works they own or co-own. Call create_document (type "checklist").

## Running it inside Claude

Return a draft in the conversation using supplied facts only. Mark missing facts [CONFIRM]. Do not call app-only tools, access accounts, save, send, publish, file, sign or pay. Catalog tools retrieve instructions only; planning tools (release readiness, release plan, EPK outline) compute checklists from what the artist supplies, not approvals. No tool executes a skill or builds an artifact. Legal and tax content is general information for professional review.

- Saving to the Artispreneur Library (`create_document`) is app-only: deliver the finished document in the conversation instead.

## Starter

> Help me find and claim royalties I'm owed. Ask me for my catalog and which organizations I'm registered with first.
