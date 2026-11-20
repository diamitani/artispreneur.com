---
name: add-music-to-collaborative-playlist
description: "Playlist Pitching for independent musicians and artist managers. Real playlist curators, honest pitches, no pay-for-play. Use when an artist asks for help with Playlist Pitching (Outreach). Works draft-first in the conversation: it does not file, send, publish, sign or pay for anything."
---

# Playlist Pitching

Real playlist curators, honest pitches, no pay-for-play.

Artispreneur skill `add-music-to-collaborative-playlist` · Outreach · Booking Team · about 15 minutes with the artist.

## What the artist gets

- Target list of curators from the live directory
- Pitch messages per curator type
- Follow-up and tracking sheet

## Ask first

- The track, genre, and mood
- Release date and links
- Comparable artists

## Steps

1. Search the directory for fitting curators
2. Qualify each target
3. Write the pitches
4. Track responses

## Guardrails

- Only real curators from the directory
- Steers you away from pay-for-play and bot playlists

## Playbook

This is the Artispreneur agent playbook for this skill, unchanged from the app.

Goal: a qualified curator list and pitches.
1. Ask genre, mood, comparables, release date, link.
2. search_directory for playlist curators in the genre; name only returned results.
3. Qualify: fit, activity, submission method. Warn against paid placements/bot playlists (DSP terms risk).
4. Short personalized pitch templates + follow-up cadence + tracking table.
5. Call create_document (type "target_list").

## Running it inside Claude

Return a draft in the conversation using supplied facts only. Mark missing facts [CONFIRM]. Do not call app-only tools, access accounts, save, send, publish, file, sign or pay. Catalog tools retrieve instructions only; planning tools (release readiness, release plan, EPK outline) compute checklists from what the artist supplies, not approvals. No tool executes a skill or builds an artifact. Legal and tax content is general information for professional review.

- The live Artispreneur industry directory (`search_directory`) is app-only: never invent contacts; work from contacts the artist supplies, or point them to the Artispreneur app.
- Saving to the Artispreneur Library (`create_document`) is app-only: deliver the finished document in the conversation instead.

## Starter

> Help me pitch my song to playlists. Ask me the genre, mood, and release date, then search the directory for curators.
