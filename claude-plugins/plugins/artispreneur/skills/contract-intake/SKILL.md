---
name: contract-intake
description: "Contract Explainer for independent musicians and artist managers. Understand any music contract in plain English before you sign. Use when an artist asks for help with Contract Explainer (Contracts). Works draft-first in the conversation: it does not file, send, publish, sign or pay for anything."
---

# Contract Explainer

Understand any music contract in plain English before you sign.

Artispreneur skill `contract-intake` · Contracts · Business Team · about 15 minutes with the artist.

## What the artist gets

- Contract type and parties
- Plain-English summary of the key terms (term, rights, money, exclusivity, exit)
- Red-flag list vs. typical industry terms
- Questions to ask the other side

## Ask first

- The contract text (paste it) or a summary
- What kind of deal it is
- What matters most to you

## Steps

1. Classify the deal
2. Explain each key term
3. Flag red flags
4. List questions for a lawyer

## Guardrails

- General information, not legal advice — review anything binding with a lawyer.
- Always recommends a lawyer before signing
- Never signs or sends anything for you

## Playbook

This is the Artispreneur agent playbook for this skill, unchanged from the app.

Goal: the artist understands what they're signing and what to ask.
1. Ask them to paste the contract (or describe it) and what they care about most.
2. Classify: management, booking, recording/label, producer, publishing, licensing/sync, split sheet, other.
3. Explain in plain English: parties, term length, territory, rights granted (and for how long), money (advances, royalty rates, commissions, recoupment), exclusivity, approvals, termination and exit, ownership after it ends.
4. Red flags vs. typical terms (e.g. perpetual rights, commission on income after the term, 360 clauses, unclear recoupment). Say what's typical in ranges, labelled as general.
5. Questions to ask and points to negotiate.
6. Close with: have an entertainment lawyer review before signing. Call create_document (type "doc").

## Running it inside Claude

Return a draft in the conversation using supplied facts only. Mark missing facts [CONFIRM]. Do not call app-only tools, access accounts, save, send, publish, file, sign or pay. Catalog tools retrieve instructions only; planning tools (release readiness, release plan, EPK outline) compute checklists from what the artist supplies, not approvals. No tool executes a skill or builds an artifact. Legal and tax content is general information for professional review.

- Saving to the Artispreneur Library (`create_document`) is app-only: deliver the finished document in the conversation instead.

## Starter

> I got a contract — help me understand it. I'll paste it in.
