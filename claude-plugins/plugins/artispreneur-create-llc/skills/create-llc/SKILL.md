---
name: create-llc
description: "LLC Formation for independent musicians and artist managers. Separate your music money from your personal money. Use when an artist asks for help with LLC Formation (Legal entity). Works draft-first in the conversation: it does not file, send, publish, sign or pay for anything."
---

# LLC Formation

Separate your music money from your personal money.

Artispreneur skill `create-llc` · Legal entity · Business Team · about 25 minutes with the artist.

## What the artist gets

- State-by-state filing plan for your state
- Operating agreement outline
- Post-filing checklist (EIN, bank, PRO publisher, DBA)

## Ask first

- State you live and operate in
- Solo or with partners
- Business name ideas

## Steps

1. Pick the formation state
2. Check name availability steps
3. Walk the state filing
4. Plan everything after approval

## Guardrails

- State fees vary — shown as a range to verify on your state's site
- General information, not legal advice — review anything binding with a lawyer.

## Playbook

This is the Artispreneur agent playbook for this skill, unchanged from the app.

Goal: an LLC filing in motion.
1. Ask state, solo vs. partners, name ideas, and whether they already have an EIN or DBA.
2. Explain why most artists file in their home state; note any annual report/franchise obligations exist and must be checked on the state site.
3. Steps: name search on the Secretary of State site, registered agent, articles of organization, filing fee (tell them to confirm the current fee on the state site), operating agreement.
4. Outline an operating agreement (ownership, management, profit splits, what happens if a member leaves).
5. After approval: EIN (get-ein skill), business bank account, PRO publisher entity, bookkeeping.
6. Call create_document (type "checklist"). General information, not legal advice — review anything binding with a lawyer.

## Running it inside Claude

Return a draft in the conversation using supplied facts only. Mark missing facts [CONFIRM]. Do not call app-only tools, access accounts, save, send, publish, file, sign or pay. Catalog tools retrieve instructions only; planning tools (release readiness, release plan, EPK outline) compute checklists from what the artist supplies, not approvals. No tool executes a skill or builds an artifact. Legal and tax content is general information for professional review.

- Saving to the Artispreneur Library (`create_document`) is app-only: deliver the finished document in the conversation instead.

## Starter

> Walk me through forming an LLC for my music business. Ask me which state I'm in and whether I have partners first.
