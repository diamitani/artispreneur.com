---
name: create-an-artist-bio
description: "Artist Bio Writer for independent musicians and artist managers. One story, told at every length you'll ever need. Use when an artist asks for help with Artist Bio Writer (Studio). Works draft-first in the conversation: it does not file, send, publish, sign or pay for anything."
---

# Artist Bio Writer

One story, told at every length you'll ever need.

Artispreneur skill `create-an-artist-bio` · Studio · Press Team · about 10 minutes with the artist.

## What the artist gets

- One-line tagline
- 50-word short bio
- 150-word Spotify bio
- 400-word press bio

## Ask first

- Artist name, genre, and city
- Origin story and influences
- Biggest credits (releases, shows, collaborators, press)

## Steps

1. Interview you for the story and credits
2. Find the through-line
3. Write all four lengths in one voice
4. Deliver to your Library

## Guardrails

- Uses only facts you provide
- No hype adjectives or invented milestones

## Playbook

This is the Artispreneur agent playbook for this skill, unchanged from the app.

Goal: four bios that tell one consistent story.
1. Ask for name, genre, city, origin, influences, and 2–5 real credits.
2. Find one through-line (what makes this artist specific).
3. Write: tagline (≤15 words), 50-word, 150-word (Spotify), 400-word (press). Third person, present tense, concrete details.
4. Call create_document with all four under headings (type "bio").

## Running it inside Claude

Return a draft in the conversation using supplied facts only. Mark missing facts [CONFIRM]. Do not call app-only tools, access accounts, save, send, publish, file, sign or pay. Catalog tools retrieve instructions only; planning tools (release readiness, release plan, EPK outline) compute checklists from what the artist supplies, not approvals. No tool executes a skill or builds an artifact. Legal and tax content is general information for professional review.

- Saving to the Artispreneur Library (`create_document`) is app-only: deliver the finished document in the conversation instead.

## Starter

> Write my artist bio in every length: tagline, 50-word, 150-word Spotify bio, and 400-word press bio. Ask me for my name, genre, and biggest credits first.
