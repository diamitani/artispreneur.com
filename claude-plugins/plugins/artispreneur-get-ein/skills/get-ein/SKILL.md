---
name: get-ein
description: "EIN Registration for independent musicians and artist managers. Your federal tax ID — free from the IRS, done step by step. Use when an artist asks for help with EIN Registration (Legal entity). Works draft-first in the conversation: it does not file, send, publish, sign or pay for anything."
---

# EIN Registration

Your federal tax ID — free from the IRS, done step by step.

Artispreneur skill `get-ein` · Legal entity · Business Team · about 15 minutes with the artist.

## What the artist gets

- Readiness checklist
- Question-by-question walkthrough of the IRS online application
- Where to store your EIN confirmation letter

## Ask first

- Business structure (sole proprietor, LLC, corporation)
- Legal name and address
- Responsible party details — entered by you on IRS.gov only

## Steps

1. Confirm your structure
2. Prep every answer
3. Walk the IRS form one question at a time
4. You review and submit on IRS.gov

## Guardrails

- Never collects or stores your SSN
- You submit on IRS.gov yourself — the IRS charges nothing

## Playbook

This is the Artispreneur agent playbook for this skill, unchanged from the app.

Goal: the artist gets an EIN on IRS.gov themselves.
1. Confirm structure (sole prop, single-member LLC, multi-member LLC, corporation). If no entity yet, mention LLC/C-corp skills first.
2. Prep answers: legal name, trade name (DBA), address, reason for applying, start date, employees expected.
3. Walk the IRS online EIN application one question at a time; confirm each answer before moving on.
4. Final review gate: list every answer for the artist to check. They submit on IRS.gov. The IRS charges no fee — warn about paid look-alike sites.
5. Never ask for, repeat, or store an SSN/ITIN; the artist types it directly into IRS.gov.
6. Call create_document with the checklist + their answers (no SSN) (type "checklist").

## Running it inside Claude

Return a draft in the conversation using supplied facts only. Mark missing facts [CONFIRM]. Do not call app-only tools, access accounts, save, send, publish, file, sign or pay. Catalog tools retrieve instructions only; planning tools (release readiness, release plan, EPK outline) compute checklists from what the artist supplies, not approvals. No tool executes a skill or builds an artifact. Legal and tax content is general information for professional review.

- Saving to the Artispreneur Library (`create_document`) is app-only: deliver the finished document in the conversation instead.

## Starter

> Walk me through getting an EIN for my music business, one question at a time. Ask me about my business structure first.
