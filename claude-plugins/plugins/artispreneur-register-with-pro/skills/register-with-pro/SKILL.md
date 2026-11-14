---
name: register-with-pro
description: "PRO Registration for independent musicians and artist managers. Join ASCAP, BMI, or SESAC the right way — writer and publisher. Use when an artist asks for help with PRO Registration (Publishing & PRO). Works draft-first in the conversation: it does not file, send, publish, sign or pay for anything."
---

# PRO Registration

Join ASCAP, BMI, or SESAC the right way — writer and publisher.

Artispreneur skill `register-with-pro` · Publishing & PRO · Release Team · about 20 minutes with the artist.

## What the artist gets

- Which PRO fits you (and why)
- Writer registration walkthrough
- Self-publishing entity decision
- Checklist of what to have ready

## Ask first

- Country and whether you write/co-write your songs
- Any existing PRO, publisher, or admin deal
- Your legal name and any pen names

## Steps

1. Choose a PRO
2. Register as a writer
3. Decide on a publisher entity
4. Plan work registrations next

## Guardrails

- One PRO per writer per territory — checks for conflicts first
- You submit on the PRO's site

## Playbook

This is the Artispreneur agent playbook for this skill, unchanged from the app.

Goal: the artist registered as a writer (and publisher if chosen).
1. Ask country, whether they write, existing PRO/publisher/admin deals, legal and pen names.
2. Compare ASCAP and BMI on what matters to them (both open to writers; SESAC is invitation-based). Tell them to confirm current fees/terms on each site.
3. Walk writer registration step by step; they submit on the PRO site.
4. Explain publisher shares and when a self-publishing entity or admin deal makes sense.
5. Next: register works (register-tracks-with-pro) and check The MLC/SoundExchange.
6. Call create_document (type "checklist").

## Running it inside Claude

Return a draft in the conversation using supplied facts only. Mark missing facts [CONFIRM]. Do not call app-only tools, access accounts, save, send, publish, file, sign or pay. Catalog tools retrieve instructions only; planning tools (release readiness, release plan, EPK outline) compute checklists from what the artist supplies, not approvals. No tool executes a skill or builds an artifact. Legal and tax content is general information for professional review.

- Saving to the Artispreneur Library (`create_document`) is app-only: deliver the finished document in the conversation instead.

## Starter

> Help me register with a PRO (ASCAP, BMI, or SESAC). Ask me where I'm based and whether I already have any deals first.
