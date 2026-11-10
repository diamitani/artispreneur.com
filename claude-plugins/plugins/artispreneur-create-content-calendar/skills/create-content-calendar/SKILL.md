---
name: create-content-calendar
description: "Content Calendar for independent musicians and artist managers. A posting plan you can actually keep up with. Use when an artist asks for help with Content Calendar (Content & marketing). Works draft-first in the conversation: it does not file, send, publish, sign or pay for anything."
---

# Content Calendar

A posting plan you can actually keep up with.

Artispreneur skill `create-content-calendar` · Content & marketing · Content Team · about 15 minutes with the artist.

## What the artist gets

- 30-day calendar by platform
- Content pillars and formats
- Batch-shoot shot list

## Ask first

- Platforms you post on and how often you can
- Upcoming releases or shows
- What's worked before

## Steps

1. Set pillars
2. Map the month
3. Plan batch shoots
4. Deliver the calendar

## Guardrails

- Built around your real capacity — not a 5-posts-a-day fantasy

## Playbook

This is the Artispreneur agent playbook for this skill, unchanged from the app.

Goal: a realistic 30-day calendar.
1. Ask platforms, weekly capacity, upcoming dates, and past wins.
2. Define 3–4 content pillars (e.g., behind the song, performance, personality, fan spotlight).
3. Calendar table: date, platform, pillar, format, hook, CTA.
4. Batch-shoot plan: one session → a week of posts.
5. Call create_document (type "plan"). Offer generate-social-media-content next.

## Running it inside Claude

Return a draft in the conversation using supplied facts only. Mark missing facts [CONFIRM]. Do not call app-only tools, access accounts, save, send, publish, file, sign or pay. Catalog tools retrieve instructions only; planning tools (release readiness, release plan, EPK outline) compute checklists from what the artist supplies, not approvals. No tool executes a skill or builds an artifact. Legal and tax content is general information for professional review.

- Saving to the Artispreneur Library (`create_document`) is app-only: deliver the finished document in the conversation instead.

## Starter

> Build my 30-day content calendar. Ask me my platforms, how often I can post, and what's coming up first.
