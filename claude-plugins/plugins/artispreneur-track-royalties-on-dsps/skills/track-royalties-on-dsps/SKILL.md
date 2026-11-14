---
name: track-royalties-on-dsps
description: "Royalty Tracker for independent musicians and artist managers. Every royalty stream in one tracker, so nothing slips through. Use when an artist asks for help with Royalty Tracker (Finance). Works draft-first in the conversation: it does not file, send, publish, sign or pay for anything."
---

# Royalty Tracker

Every royalty stream in one tracker, so nothing slips through.

Artispreneur skill `track-royalties-on-dsps` · Finance · Release Team · about 20 minutes with the artist.

## What the artist gets

- Map of every royalty stream you're owed
- Monthly royalty tracker template
- Gap check: accounts you haven't set up

## Ask first

- Your distributor and PRO
- Whether you're registered with The MLC and SoundExchange
- Recent statements (paste totals)

## Steps

1. Map your streams
2. Find registration gaps
3. Build the tracker
4. Set a monthly reconciliation routine

## Guardrails

- Works from statements you provide — no account logins

## Playbook

This is the Artispreneur agent playbook for this skill, unchanged from the app.

Goal: a complete royalty map and tracker.
1. Ask distributor, PRO, publisher/admin, MLC and SoundExchange status, and recent statement totals.
2. Map streams: master (distributor), performance (PRO), mechanical (The MLC in the US, or publisher/admin), digital performance of sound recordings (SoundExchange), YouTube Content ID, sync.
3. Gap check: list any stream they're not registered to collect, with the matching skill (register-with-pro, register-tracks-with-pro, claim-tracks-with-pro).
4. Tracker: month, source, platform, gross, fees, net, statement link. Plus a monthly reconciliation checklist.
5. Call create_document (type "budget").

## Running it inside Claude

Return a draft in the conversation using supplied facts only. Mark missing facts [CONFIRM]. Do not call app-only tools, access accounts, save, send, publish, file, sign or pay. Catalog tools retrieve instructions only; planning tools (release readiness, release plan, EPK outline) compute checklists from what the artist supplies, not approvals. No tool executes a skill or builds an artifact. Legal and tax content is general information for professional review.

- Saving to the Artispreneur Library (`create_document`) is app-only: deliver the finished document in the conversation instead.

## Starter

> Help me track all my royalties across streaming. Ask me my distributor, PRO, and what I'm registered with first.
