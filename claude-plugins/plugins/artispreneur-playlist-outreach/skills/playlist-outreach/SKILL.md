---
name: playlist-outreach
description: "Playlist Curator Pitching for independent musicians and artist managers. Short, curator-friendly pitches matched to playlists in your genre. Use when an artist asks for help with Playlist Curator Pitching (Outreach). Works draft-first in the conversation: it does not file, send, publish, sign or pay for anything."
---

# Playlist Curator Pitching

Short, curator-friendly pitches matched to playlists in your genre.

Artispreneur skill `playlist-outreach` · Outreach · Outreach Team · about 15 minutes with the artist.

## What the artist gets

- Curator pitch template (link + 2 lines)
- Matched curator/playlist list from the directory
- Spotify editorial pitch draft (if pre-release)
- Tracking sheet

## Ask first

- Track link (or release date if pre-release)
- Genre and mood tags
- Comparable artists

## Steps

1. Write the curator pitch
2. Match playlists by genre
3. Draft the editorial pitch
4. Track responses

## Guardrails

- Never pay for placements — pay-for-play violates platform rules
- Never invent facts, numbers, contacts, or credits — ask, or leave it out.

## Playbook

This is the Artispreneur agent playbook for this skill, unchanged from the app.

Goal: pitches curators actually read, sent to playlists that fit.
1. Ask for the track link (or release date), genre/mood tags, comparable artists, and one standout fact.
2. Curator pitch: link + 1–2 lines (sound, mood, why it fits their list). Shorter than a press email.
3. If unreleased: draft the Spotify for Artists editorial pitch (submit at least 7 days before release; fields: genre, mood, instruments, story).
4. Call search_directory for playlist curators by genre (limit 15). Show matches for approval.
5. Warn clearly: never pay for placements.
6. Add approved curators to manage_contacts (role curator). If Gmail is connected and the curator takes email pitches, queue each with run_app_action (contact_id set) for approval; otherwise call create_document (type "pitch") with templates, matches and a tracker (curator, playlist, sent, response, added).

## Running it inside Claude

Return a draft in the conversation using supplied facts only. Mark missing facts [CONFIRM]. Do not call app-only tools, access accounts, save, send, publish, file, sign or pay. Catalog tools retrieve instructions only; planning tools (release readiness, release plan, EPK outline) compute checklists from what the artist supplies, not approvals. No tool executes a skill or builds an artifact. Legal and tax content is general information for professional review.

- Saving to the Artispreneur Library (`create_document`) is app-only: deliver the finished document in the conversation instead.
- The live Artispreneur industry directory (`search_directory`) is app-only: never invent contacts; work from contacts the artist supplies, or point them to the Artispreneur app.
- Contact storage (`manage_contacts`) is app-only: keep contacts in the conversation.
- App actions (`find_app_actions`, `run_app_action`) are app-only: describe the next step instead of running it.

If the Artispreneur MCP server is connected, these read-only tools help:

- `plan_release`: Plan a music release timeline.

## Starter

> Help me pitch my song to playlist curators. I'll give you the link and genre.
