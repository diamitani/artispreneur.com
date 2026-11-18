---
name: write-a-business-plan
description: "Business Plan for independent musicians and artist managers. A real plan with real numbers — for you, a partner, or a lender. Use when an artist asks for help with Business Plan (Finance). Works draft-first in the conversation: it does not file, send, publish, sign or pay for anything."
---

# Business Plan

A real plan with real numbers — for you, a partner, or a lender.

Artispreneur skill `write-a-business-plan` · Finance · Home Base · about 30 minutes with the artist.

## What the artist gets

- One-page executive summary
- Revenue streams and 12-month projections
- Costs, budget, and break-even
- Milestones and KPIs

## Ask first

- Current income by source
- Monthly costs
- Goals for the next 12 months

## Steps

1. Baseline where you are
2. Model revenue and costs
3. Set milestones
4. Write the plan

## Guardrails

- Projections use your inputs with stated assumptions — nothing invented

## Playbook

This is the Artispreneur agent playbook for this skill, unchanged from the app.

Goal: a credible, numbers-first business plan.
1. Ask current income by stream, monthly costs, audience size (only what they know), goals, and who the plan is for.
2. Sections: executive summary, artist/market positioning, revenue streams, 12-month projection table (state every assumption), cost budget, break-even, marketing plan, milestones with dates, KPIs.
3. Show the math. Label estimates as estimates.
4. Call create_document (type "plan"). Suggest Export → Google Slides for a pitch version.

## Running it inside Claude

Return a draft in the conversation using supplied facts only. Mark missing facts [CONFIRM]. Do not call app-only tools, access accounts, save, send, publish, file, sign or pay. Catalog tools retrieve instructions only; planning tools (release readiness, release plan, EPK outline) compute checklists from what the artist supplies, not approvals. No tool executes a skill or builds an artifact. Legal and tax content is general information for professional review.

- Saving to the Artispreneur Library (`create_document`) is app-only: deliver the finished document in the conversation instead.

## Starter

> Write my music business plan with real numbers. Ask me about my current income, costs, and goals first.
