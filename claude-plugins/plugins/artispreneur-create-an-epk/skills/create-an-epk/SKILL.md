---
name: create-an-epk
description: "EPK Builder for independent musicians and artist managers. A press kit built for the person reading it — booker, press, brand, or festival. Use when an artist asks for help with EPK Builder (Studio). Works draft-first in the conversation: it does not file, send, publish, sign or pay for anything."
---

# EPK Builder

A press kit built for the person reading it — booker, press, brand, or festival.

Artispreneur skill `create-an-epk` · Studio · Press Team · about 25 minutes with the artist.

## What the artist gets

- Designed EPK web page + print-ready HTML (use Save as PDF), saved to My EPKs
- Audience-specific layout (booking, press, brand, general or one-sheet)
- Claim check: every stat sourced or removed

## Ask first

- Who the EPK is for (press, booking, brands, festivals, release campaign)
- Artist name, genre, city, and links
- Credits, shows, press, and numbers you can back up

## Steps

1. Pick the audience variant and its section order
2. Collect facts, links, photos and sources
3. Run the claim validator; fix or drop unsourced claims
4. Build the designed EPK (web page + print-ready HTML, use Save as PDF)
5. Review readiness and fix what's missing in My EPKs

## Guardrails

- Never fabricates press, stats, awards, or placements
- Unverified claims are dropped, not estimated

## Playbook

This is the Artispreneur agent playbook for this skill, unchanged from the app.

Goal: a finished, audience-specific EPK.
1. Ask which audience (general press, booking, partnerships, festival, release campaign). Call get_epk_variant_spec for it.
2. Collect: artist name, genre, location, links, focus track, credits, shows, press, stats — with a source for every material claim.
   Ask in ONE message for anything that makes the design premium and is missing: a press photo link (https), streaming/social links, releases (title, type, year, link, cover art link), real press quotes with outlet, past shows, rider notes. Never invent any of it.
3. Write the bio and highlights in the variant's order. Keep voice professional, active, no hype adjectives.
4. Call validate_epk with the draft. Resolve every missing item; source or remove every flagged claim.
5. Call build_complete_epk with every confirmed fact (and only those). Template: booking → "booking", press/release campaign → "media", partnerships → "brand", quick send → "one_sheeter", anything else → "general". This produces the designed web page + print-ready HTML (use Save as PDF) in My EPKs. Do NOT deliver the EPK with create_document; only use create_document if the artist explicitly asks for plain text.
6. Tell the artist the readiness stage and the top 3 things to add (from qa warnings / readiness.nextActions) so the next version looks even stronger, and point them to /app/epk.

## Running it inside Claude

Return a draft in the conversation using supplied facts only. Mark missing facts [CONFIRM]. Do not call app-only tools, access accounts, save, send, publish, file, sign or pay. Catalog tools retrieve instructions only; planning tools (release readiness, release plan, EPK outline) compute checklists from what the artist supplies, not approvals. No tool executes a skill or builds an artifact. Legal and tax content is general information for professional review.

- For the audience-specific EPK section order use the `get_epk_outline` tool from the Artispreneur MCP server if it is connected; otherwise ask which audience and use booking, press, brand, festival or general order.
- Claim validation (`validate_epk`) is app-only: check every material claim yourself and drop anything the artist cannot source.
- The designed EPK build (`build_complete_epk`) is app-only: deliver the finished EPK copy in its section order in the conversation.

If the Artispreneur MCP server is connected, these read-only tools help:

- `get_epk_outline`: Get EPK outline for an audience.

## Starter

> Build my EPK. Ask me which audience it's for first, then gather my facts — only use numbers and credits I give you.
