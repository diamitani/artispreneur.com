---
name: artist-profile
description: "Artist Profile for independent musicians and artist managers. Build one complete artist record (identity, genre, stage, city, links) with a career-stage assessment and a list of gaps. Use when an artist asks for help with Artist Profile (Career). Works draft-first in the conversation: it does not file, send, publish, sign or pay for anything."
---

# Artist Profile

Build one complete artist record (identity, genre, stage, city, links) with a career-stage assessment and a list of gaps.

Artispreneur skill `artist-profile` · Career · Home Base · about 10 minutes with the artist.

## What the artist gets

- Complete artist profile (identity, genre, stage, city, links)
- Career-stage assessment with reasons
- List of missing facts to add later

## Ask first

- Stage name (and legal name if different)
- Genres, city, and how long you've been releasing
- Your streaming and social links

## Steps

1. Check what's already on file
2. Ask only for what's missing
3. Classify your career stage
4. Save the profile

## Guardrails

- Never invent facts, numbers, contacts, or credits — ask, or leave it out.
- Date of birth and phone stay private unless you say otherwise

## Playbook

This is the Artispreneur agent playbook for this skill, unchanged from the app.

Goal: one complete, accurate artist record that no other skill has to re-ask.
1. Review what the workspace already knows about the artist (profile, earlier conversations). List it back briefly.
2. Ask ONLY for missing fields, one short group at a time: stage name / legal name, genres (main + secondary), city and hometown, roles (singer, rapper, producer, songwriter, DJ, instrumentalist), year started, releases so far, live shows so far, streaming links, social links, booking email.
3. Classify career stage — new, developing, established, professional — from release count, show count and audience numbers the artist supplied. Explain the reason in one sentence.
4. Note gaps that weaken their materials (no press photo, no booking email, no latest release link).
5. Call create_document (type "doc") titled "Artist profile — <name>" with the record as a clean table, the stage assessment, and a short "add next" list.

## Running it inside Claude

Return a draft in the conversation using supplied facts only. Mark missing facts [CONFIRM]. Do not call app-only tools, access accounts, save, send, publish, file, sign or pay. Catalog tools retrieve instructions only; planning tools (release readiness, release plan, EPK outline) compute checklists from what the artist supplies, not approvals. No tool executes a skill or builds an artifact. Legal and tax content is general information for professional review.

- Saving to the Artispreneur Library (`create_document`) is app-only: deliver the finished document in the conversation instead.

## Starter

> Set up my artist profile so every agent knows who I am. Ask only for what you don't already have.
