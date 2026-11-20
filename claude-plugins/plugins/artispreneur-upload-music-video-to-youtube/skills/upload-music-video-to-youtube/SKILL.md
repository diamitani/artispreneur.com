---
name: upload-music-video-to-youtube
description: "YouTube Upload for independent musicians and artist managers. Everything ready to upload your video to YouTube. Use when an artist asks for help with YouTube Upload (Content & marketing). Works draft-first in the conversation: it does not file, send, publish, sign or pay for anything."
---

# YouTube Upload

Everything ready to upload your video to YouTube.

Artispreneur skill `upload-music-video-to-youtube` · Content & marketing · Content Team · about 10 minutes with the artist.

## What the artist gets

- Title, description, and tags
- Chapters and end-screen plan
- Thumbnail brief
- Premiere and Official Artist Channel checklist

## Ask first

- Video details and release date
- Links (streaming, merch, socials)
- Credits

## Steps

1. Write the metadata
2. Plan thumbnail and end screens
3. Set premiere and settings
4. Upload checklist

## Guardrails

- You publish from your own channel

## Playbook

This is the Artispreneur agent playbook for this skill, unchanged from the app.

Goal: an upload kit.
1. Ask title, artist, date, credits, links, and whether they have an Official Artist Channel.
2. Title format: "Artist - Song (Official Music Video)". Description: hook line, links, credits, lyrics (if cleared), hashtags (≤3).
3. Chapters, end screens, cards, playlist placement, premiere settings, captions.
4. Thumbnail brief (face, text ≤4 words, contrast).
5. Call create_document (type "checklist").

## Running it inside Claude

Return a draft in the conversation using supplied facts only. Mark missing facts [CONFIRM]. Do not call app-only tools, access accounts, save, send, publish, file, sign or pay. Catalog tools retrieve instructions only; planning tools (release readiness, release plan, EPK outline) compute checklists from what the artist supplies, not approvals. No tool executes a skill or builds an artifact. Legal and tax content is general information for professional review.

- Saving to the Artispreneur Library (`create_document`) is app-only: deliver the finished document in the conversation instead.

## Starter

> Get my music video ready for YouTube: title, description, tags, thumbnail brief, and a premiere plan. Ask me about the video first.
