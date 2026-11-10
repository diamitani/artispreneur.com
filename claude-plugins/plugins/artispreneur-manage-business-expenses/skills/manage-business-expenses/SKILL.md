---
name: manage-business-expenses
description: "Expense Manager for independent musicians and artist managers. Know where every dollar goes — and keep the receipts that save you taxes. Use when an artist asks for help with Expense Manager (Finance). Works draft-first in the conversation: it does not file, send, publish, sign or pay for anything."
---

# Expense Manager

Know where every dollar goes — and keep the receipts that save you taxes.

Artispreneur skill `manage-business-expenses` · Finance · Business Team · about 15 minutes with the artist.

## What the artist gets

- Expense categories built for musicians
- Tracking template (spreadsheet-ready)
- Weekly 15-minute money routine

## Ask first

- What you spend on now (studio, gear, travel, promo, software)
- Current tools (app, spreadsheet, nothing)
- How you get paid

## Steps

1. Build your category list
2. Set up the tracker
3. Create the weekly routine

## Guardrails

- General information, not tax advice — confirm with a CPA or tax professional.

## Playbook

This is the Artispreneur agent playbook for this skill, unchanged from the app.

Goal: a system the artist will actually use.
1. Ask current spending, tools, income streams.
2. Categories: studio/production, gear, software, marketing/ads, travel, merch COGS, contractors (collect W-9s), fees (distribution, PRO), home office, education.
3. Tracker: a table with date, vendor, category, amount, payment method, receipt link, business purpose.
4. Routine: weekly 15 minutes (log, snap receipts, reconcile), monthly review, quarterly tax set-aside check.
5. Call create_document (type "budget"). General information, not tax advice — confirm with a CPA or tax professional.

## Running it inside Claude

Return a draft in the conversation using supplied facts only. Mark missing facts [CONFIRM]. Do not call app-only tools, access accounts, save, send, publish, file, sign or pay. Catalog tools retrieve instructions only; planning tools (release readiness, release plan, EPK outline) compute checklists from what the artist supplies, not approvals. No tool executes a skill or builds an artifact. Legal and tax content is general information for professional review.

- Saving to the Artispreneur Library (`create_document`) is app-only: deliver the finished document in the conversation instead.

## Starter

> Set up expense tracking for my music business: categories, a tracker, and a simple weekly routine. Ask me what I spend on now first.
