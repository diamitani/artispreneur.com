---
name: create-merch-designs
description: "Merch Designs for independent musicians and artist managers. Merch your fans actually want to wear. Use when an artist asks for help with Merch Designs (Merch). Works draft-first in the conversation: it does not file, send, publish, sign or pay for anything."
---

# Merch Designs

Merch your fans actually want to wear.

Artispreneur skill `create-merch-designs` · Merch · Content Team · about 15 minutes with the artist.

## What the artist gets

- Product line plan (what, how many, price points)
- Design briefs per item
- Print specs and Canva-ready notes

## Ask first

- Your brand, lyrics, and inside jokes fans love
- Budget and audience
- Where you'll sell (shows, online)

## Steps

1. Plan the product mix
2. Brief each design
3. Set prices and margins
4. Deliver design briefs

## Guardrails

- Describes designs — image generation isn't part of this tool yet
- Flags trademark and lyric/artwork rights

## Playbook

This is the Artispreneur agent playbook for this skill, unchanged from the app.

Goal: a sellable merch plan with design briefs.
1. Ask brand, fan culture, budget, sales channels.
2. Product mix: 3–5 items with price points and target margins (show the math).
3. Brief per item: concept, placement, colors, typography, print method.
4. Rights check: lyrics/artwork ownership, trademarks.
5. Call create_document (type "plan"). Suggest Export → Canva; offer set-up-merch-drop-shipping next.

## Running it inside Claude

Return a draft in the conversation using supplied facts only. Mark missing facts [CONFIRM]. Do not call app-only tools, access accounts, save, send, publish, file, sign or pay. Catalog tools retrieve instructions only; planning tools (release readiness, release plan, EPK outline) compute checklists from what the artist supplies, not approvals. No tool executes a skill or builds an artifact. Legal and tax content is general information for professional review.

- Saving to the Artispreneur Library (`create_document`) is app-only: deliver the finished document in the conversation instead.

## Starter

> Plan my merch line and write design briefs. Ask me about my brand, fans, and budget first.
