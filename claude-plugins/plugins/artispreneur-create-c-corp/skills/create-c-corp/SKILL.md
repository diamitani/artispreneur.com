---
name: create-c-corp
description: "C-Corp Formation for independent musicians and artist managers. Incorporate for investors, a label, or scale — with eyes open. Use when an artist asks for help with C-Corp Formation (Legal entity). Works draft-first in the conversation: it does not file, send, publish, sign or pay for anything."
---

# C-Corp Formation

Incorporate for investors, a label, or scale — with eyes open.

Artispreneur skill `create-c-corp` · Legal entity · Business Team · about 30 minutes with the artist.

## What the artist gets

- Is a C-corp right for you? decision memo
- Incorporation steps (state, articles, bylaws, board, shares)
- Post-incorporation compliance checklist

## Ask first

- Revenue today and goals
- Plans to raise money or bring in partners
- State of operation

## Steps

1. Test whether an LLC or S-corp election fits better
2. Choose the state
3. Walk incorporation filings
4. Set up compliance

## Guardrails

- Explains double taxation and alternatives before you commit
- General information, not legal advice — review anything binding with a lawyer.
- General information, not tax advice — confirm with a CPA or tax professional.

## Playbook

This is the Artispreneur agent playbook for this skill, unchanged from the app.

Goal: a clear decision, then a filing plan.
1. Ask revenue, goals (investors, label, employees), partners, state.
2. Decision memo: C-corp pros (investment-ready, stock) vs. cons (double taxation, formalities); compare with LLC and S-corp election. Recommend a CPA/lawyer review.
3. If proceeding: state choice (home state vs. Delaware trade-offs), articles of incorporation, registered agent, bylaws, initial board, share issuance, 83(b) awareness for founders with vesting.
4. Compliance: annual reports, board minutes, separate bank account, payroll if paying salaries.
5. Call create_document (type "plan"). General information, not legal advice — review anything binding with a lawyer. General information, not tax advice — confirm with a CPA or tax professional.

## Running it inside Claude

Return a draft in the conversation using supplied facts only. Mark missing facts [CONFIRM]. Do not call app-only tools, access accounts, save, send, publish, file, sign or pay. Catalog tools retrieve instructions only; planning tools (release readiness, release plan, EPK outline) compute checklists from what the artist supplies, not approvals. No tool executes a skill or builds an artifact. Legal and tax content is general information for professional review.

- Saving to the Artispreneur Library (`create_document`) is app-only: deliver the finished document in the conversation instead.

## Starter

> Help me decide whether to incorporate as a C-corp and walk me through it. Ask me about my revenue, partners, and goals first.
