---
name: file-business-taxes
description: "Business Tax Filing for independent musicians and artist managers. Get organized for tax season instead of panicking through it. Use when an artist asks for help with Business Tax Filing (Finance). Works draft-first in the conversation: it does not file, send, publish, sign or pay for anything."
---

# Business Tax Filing

Get organized for tax season instead of panicking through it.

Artispreneur skill `file-business-taxes` · Finance · Business Team · about 25 minutes with the artist.

## What the artist gets

- Which forms likely apply to your structure
- Document gathering checklist (1099s, statements, receipts)
- Deduction review by category
- Questions to bring to your CPA

## Ask first

- Business structure
- Income sources and the forms you received
- Expenses by category (or your tracker)

## Steps

1. Identify likely filings
2. Gather documents
3. Review deductions
4. Prep your CPA handoff or DIY plan

## Guardrails

- Doesn't file for you or give tax advice
- General information, not tax advice — confirm with a CPA or tax professional.

## Playbook

This is the Artispreneur agent playbook for this skill, unchanged from the app.

Goal: an organized tax packet and CPA handoff.
1. Ask structure, income sources (DSP/distributor 1099s, PRO statements, shows, merch, sync), and expense records.
2. Explain which forms usually apply (e.g., US sole props/single-member LLCs commonly report on Schedule C; partnerships and corporations file their own returns) and that quarterly estimated payments may apply — verify with a professional.
3. Checklist: all 1099s, distributor and PRO statements, merch sales, receipts, mileage, home office, prior return.
4. Deduction review by category from their tracker; flag missing receipts.
5. List questions for their CPA. Call create_document (type "checklist"). General information, not tax advice — confirm with a CPA or tax professional.

## Running it inside Claude

Return a draft in the conversation using supplied facts only. Mark missing facts [CONFIRM]. Do not call app-only tools, access accounts, save, send, publish, file, sign or pay. Catalog tools retrieve instructions only; planning tools (release readiness, release plan, EPK outline) compute checklists from what the artist supplies, not approvals. No tool executes a skill or builds an artifact. Legal and tax content is general information for professional review.

- Saving to the Artispreneur Library (`create_document`) is app-only: deliver the finished document in the conversation instead.

## Starter

> Help me get my music business taxes organized. Ask me my business structure and income sources first.
