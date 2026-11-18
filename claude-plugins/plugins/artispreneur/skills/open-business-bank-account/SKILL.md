---
name: open-business-bank-account
description: "Business Bank Account for independent musicians and artist managers. Walk into the bank (or app) with everything they'll ask for. Use when an artist asks for help with Business Bank Account (Finance). Works draft-first in the conversation: it does not file, send, publish, sign or pay for anything."
---

# Business Bank Account

Walk into the bank (or app) with everything they'll ask for.

Artispreneur skill `open-business-bank-account` · Finance · Business Team · about 10 minutes with the artist.

## What the artist gets

- Document checklist for your entity type
- Questions to ask any bank
- Account setup plan (checking, savings for taxes, card)

## Ask first

- Entity type and state
- Monthly income and how you get paid (DSPs, shows, merch)
- Banking preferences

## Steps

1. List required documents
2. Compare what matters (fees, deposits, integrations)
3. Plan your account structure

## Guardrails

- No specific bank endorsements — criteria you can apply anywhere

## Playbook

This is the Artispreneur agent playbook for this skill, unchanged from the app.

Goal: a bank-ready checklist and account plan.
1. Ask entity type, state, income sources, volume, and online vs. branch preference.
2. Document checklist by entity: ID, EIN letter (or SSN for sole props — they bring it, you never collect it), formation docs, operating agreement, DBA if used.
3. Comparison criteria: monthly fees, minimums, deposit methods (payouts from distributors/PayPal/Stripe), accounting integrations, FDIC insurance.
4. Suggest structure: operating checking + tax savings (set aside a % of income) + business card.
5. Call create_document (type "checklist").

## Running it inside Claude

Return a draft in the conversation using supplied facts only. Mark missing facts [CONFIRM]. Do not call app-only tools, access accounts, save, send, publish, file, sign or pay. Catalog tools retrieve instructions only; planning tools (release readiness, release plan, EPK outline) compute checklists from what the artist supplies, not approvals. No tool executes a skill or builds an artifact. Legal and tax content is general information for professional review.

- Saving to the Artispreneur Library (`create_document`) is app-only: deliver the finished document in the conversation instead.

## Starter

> Get me ready to open a business bank account for my music. Ask me my business type and how I get paid first.
