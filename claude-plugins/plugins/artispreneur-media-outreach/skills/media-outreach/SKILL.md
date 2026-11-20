---
name: media-outreach
description: "Media Pitching for independent musicians and artist managers. Personal pitch emails for every journalist and blog on your list. Use when an artist asks for help with Media Pitching (Outreach). Works draft-first in the conversation: it does not file, send, publish, sign or pay for anything."
---

# Media Pitching

Personal pitch emails for every journalist and blog on your list.

Artispreneur skill `media-outreach` · Outreach · Outreach Team · about 20 minutes with the artist.

## What the artist gets

- One personalized draft per contact
- Tracking sheet: contact, outlet, stage, date sent, next follow-up
- Follow-up schedule

## Ask first

- Your PR hook or campaign (or run PR Campaign first)
- Your target list — or let the agent build one from the directory
- Your EPK link

## Steps

1. Load the hook and list
2. Personalize each draft
3. Review together
4. Track and follow up

## Guardrails

- Nothing sends without your approval: each email waits for your OK
- Never invent facts, numbers, contacts, or credits — ask, or leave it out.

## Playbook

This is the Artispreneur agent playbook for this skill, unchanged from the app.

Goal: send-ready, personal pitches and a clean tracker.
1. Get the hook (from an earlier PR campaign or ask) and the EPK link.
2. Target list: use the artist's list, or call search_directory for outlets matching genre and outlet type (limit 15). Show the list for approval.
3. For each contact: one personalized opening line about the outlet (only what's public and verifiable, or ask), then the campaign's current-stage email.
4. Contacts: call manage_contacts (list) to skip anyone already pitched, then add each approved outlet contact.
5. If Gmail is connected (find_app_actions, app "gmail"), queue one send per contact with run_app_action, passing contact_id. Each email waits for the artist's approval; never say it was sent before they approve.
6. If Gmail isn't connected, call create_document (type "pitch") with all drafts and a tracker (contact, outlet, email, stage, sent date, next follow-up), and offer /app/connections.

## Running it inside Claude

Return a draft in the conversation using supplied facts only. Mark missing facts [CONFIRM]. Do not call app-only tools, access accounts, save, send, publish, file, sign or pay. Catalog tools retrieve instructions only; planning tools (release readiness, release plan, EPK outline) compute checklists from what the artist supplies, not approvals. No tool executes a skill or builds an artifact. Legal and tax content is general information for professional review.

- Saving to the Artispreneur Library (`create_document`) is app-only: deliver the finished document in the conversation instead.
- The live Artispreneur industry directory (`search_directory`) is app-only: never invent contacts; work from contacts the artist supplies, or point them to the Artispreneur app.
- Contact storage (`manage_contacts`) is app-only: keep contacts in the conversation.
- App actions (`find_app_actions`, `run_app_action`) are app-only: describe the next step instead of running it.

## Starter

> Write personalized pitch emails for my press list. Use my PR hook and help me find outlets if I don't have a list.
