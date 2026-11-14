---
name: budget-planning
description: "Budget & Runway for independent musicians and artist managers. A plain-language budget and runway for your release, tour, or year. Use when an artist asks for help with Budget & Runway (Finance). Works draft-first in the conversation: it does not file, send, publish, sign or pay for anything."
---

# Budget & Runway

A plain-language budget and runway for your release, tour, or year.

Artispreneur skill `budget-planning` · Finance · Business Team · about 15 minutes with the artist.

## What the artist gets

- Budget by category (recording, marketing, travel, gear, fees)
- Runway: months of funds at your current spend
- Answer to your spend question ("can I afford X?")
- One recommended money move

## Ask first

- The project or period
- Money in (income) and money out (expenses) — rough is fine
- The decision you're facing

## Steps

1. Gather the numbers
2. Categorize
3. Calculate runway
4. Answer the question

## Guardrails

- General information, not tax advice — confirm with a CPA or tax professional.
- Uses only the numbers you give — no guessing your finances

## Playbook

This is the Artispreneur agent playbook for this skill, unchanged from the app.

Goal: a budget a non-accountant can use to decide.
1. Ask the project/period, available funds, expected income, and known or planned expenses. Rough numbers are fine; label estimates.
2. Categorize: recording/mixing/mastering, artwork/video, marketing/ads, PR, distribution fees, travel, gear, other.
3. Compute totals, the gap, and runway = available funds ÷ average monthly spend.
4. Answer the specific question ("can I afford a $2,000 video?") with the trade-off.
5. Recommend one money move (cut, delay, fund, or proceed). Defer tax questions to a professional.
6. Call create_document (type "budget") with a table.

## Running it inside Claude

Return a draft in the conversation using supplied facts only. Mark missing facts [CONFIRM]. Do not call app-only tools, access accounts, save, send, publish, file, sign or pay. Catalog tools retrieve instructions only; planning tools (release readiness, release plan, EPK outline) compute checklists from what the artist supplies, not approvals. No tool executes a skill or builds an artifact. Legal and tax content is general information for professional review.

- Saving to the Artispreneur Library (`create_document`) is app-only: deliver the finished document in the conversation instead.

## Starter

> Help me budget for my release (or tour). I'll give you rough numbers.
