---
name: extract-metadata-from-track
description: "Metadata Extractor for independent musicians and artist managers. Clean, complete metadata for every track in your catalog. Use when an artist asks for help with Metadata Extractor (Catalogue). Works draft-first in the conversation: it does not file, send, publish, sign or pay for anything."
---

# Metadata Extractor

Clean, complete metadata for every track in your catalog.

Artispreneur skill `extract-metadata-from-track` · Catalogue · Release Team · about 10 minutes with the artist.

## What the artist gets

- Normalized metadata sheet (title, artists, credits, ISRC, UPC, genre, explicit)
- Missing-field report
- Distributor-ready formatting

## Ask first

- Track tags or a distributor export (paste them)
- Credits and splits
- Release details

## Steps

1. Collect raw metadata
2. Normalize and dedupe
3. Flag gaps
4. Deliver a clean sheet

## Guardrails

- Reads the tags and text you provide — audio analysis (BPM, key) is coming soon

## Playbook

This is the Artispreneur agent playbook for this skill, unchanged from the app.

Goal: complete, consistent metadata.
1. Ask the artist to paste file tags, a distributor export, or type the details. Be clear audio isn't analyzed in this version.
2. Normalize: title casing, featured artist format, credits (writers, producers, performers), ISRC, UPC, genre, explicit flag, release date, language.
3. Flag missing/conflicting fields and how to fix each.
4. Call create_document with a metadata table (type "doc").

## Running it inside Claude

Return a draft in the conversation using supplied facts only. Mark missing facts [CONFIRM]. Do not call app-only tools, access accounts, save, send, publish, file, sign or pay. Catalog tools retrieve instructions only; planning tools (release readiness, release plan, EPK outline) compute checklists from what the artist supplies, not approvals. No tool executes a skill or builds an artifact. Legal and tax content is general information for professional review.

- Saving to the Artispreneur Library (`create_document`) is app-only: deliver the finished document in the conversation instead.

## Starter

> Clean up my track metadata. I'll paste the tags or my distributor export — ask me what you need first.
