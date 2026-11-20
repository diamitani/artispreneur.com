---
name: booking-outreach
description: "Booking Outreach for independent musicians and artist managers. Venue and promoter outreach for the cities and dates you want. Use when an artist asks for help with Booking Outreach (Outreach). Works draft-first in the conversation: it does not file, send, publish, sign or pay for anything."
---

# Booking Outreach

Venue and promoter outreach for the cities and dates you want.

Artispreneur skill `booking-outreach` · Outreach · Outreach Team · about 20 minutes with the artist.

## What the artist gets

- Booking inquiry email template
- Matched venue/promoter list for your market
- Follow-up sequence
- Show tracker: venue, date, status, offer

## Ask first

- Target city/region and date range
- Draw you can honestly expect (or past show numbers)
- Your EPK link

## Steps

1. Set the market and dates
2. Write the inquiry
3. Match venues
4. Track to confirmed shows

## Guardrails

- Never overstate draw — bookers check
- Never invent facts, numbers, contacts, or credits — ask, or leave it out.

## Playbook

This is the Artispreneur agent playbook for this skill, unchanged from the app.

Goal: booking inquiries that get answers, and a tracker to confirmed shows.
1. Ask city/region, date range, set length, honest expected draw (past numbers), and the EPK link. Suggest building or updating the EPK first if missing.
2. Inquiry email: who you are (one line), proposed dates, draw/history, what you're asking for (support slot, headline, residency), EPK link. Under 120 words.
3. Call search_directory for venues/promoters in the market (limit 15), matched by genre and capacity fit. Show for approval.
4. Follow-up at 7 days, final at 14 days.
5. Contacts: check manage_contacts so no venue is pitched twice; add each approved venue contact.
6. If Gmail is connected, queue each inquiry with run_app_action (contact_id set) for the artist's approval. Otherwise call create_document (type "pitch") with the inquiries and a show tracker (venue, contact, date requested, status, offer terms).

## Running it inside Claude

Return a draft in the conversation using supplied facts only. Mark missing facts [CONFIRM]. Do not call app-only tools, access accounts, save, send, publish, file, sign or pay. Catalog tools retrieve instructions only; planning tools (release readiness, release plan, EPK outline) compute checklists from what the artist supplies, not approvals. No tool executes a skill or builds an artifact. Legal and tax content is general information for professional review.

- Saving to the Artispreneur Library (`create_document`) is app-only: deliver the finished document in the conversation instead.
- The live Artispreneur industry directory (`search_directory`) is app-only: never invent contacts; work from contacts the artist supplies, or point them to the Artispreneur app.
- Contact storage (`manage_contacts`) is app-only: keep contacts in the conversation.
- App actions (`find_app_actions`, `run_app_action`) are app-only: describe the next step instead of running it.

## Starter

> Help me book shows. I'll tell you the city and dates I want.
