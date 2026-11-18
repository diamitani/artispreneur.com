---
name: analyze-social-media-engagement
description: "Engagement Audit for independent musicians and artist managers. See what's working, what's not, and what to post next. Use when an artist asks for help with Engagement Audit (Content & marketing). Works draft-first in the conversation: it does not file, send, publish, sign or pay for anything."
---

# Engagement Audit

See what's working, what's not, and what to post next.

Artispreneur skill `analyze-social-media-engagement` · Content & marketing · Content Team · about 15 minutes with the artist.

## What the artist gets

- Engagement audit by platform and format
- Top and bottom posts with reasons
- Five concrete changes for next month

## Ask first

- Your insights numbers (paste them) for recent posts
- Goals (followers, streams, ticket sales)
- Posting frequency

## Steps

1. Collect your numbers
2. Compare formats and topics
3. Find patterns
4. Recommend changes

## Guardrails

- Only analyzes numbers you provide — never invents benchmarks as your data

## Playbook

This is the Artispreneur agent playbook for this skill, unchanged from the app.

Goal: an honest audit with next steps.
1. Ask platforms, goals, and to paste recent post stats (reach, likes, comments, shares, saves, follows).
2. Compute engagement rate per post; group by format, topic, time.
3. Top 3 / bottom 3 with likely reasons. Clearly separate their data from general guidance.
4. Five specific changes for next month and what metric to watch.
5. Call create_document (type "doc").

## Running it inside Claude

Return a draft in the conversation using supplied facts only. Mark missing facts [CONFIRM]. Do not call app-only tools, access accounts, save, send, publish, file, sign or pay. Catalog tools retrieve instructions only; planning tools (release readiness, release plan, EPK outline) compute checklists from what the artist supplies, not approvals. No tool executes a skill or builds an artifact. Legal and tax content is general information for professional review.

- Saving to the Artispreneur Library (`create_document`) is app-only: deliver the finished document in the conversation instead.

## Starter

> Audit my social media engagement. I'll paste my recent post numbers — ask me which platforms and goals first.
