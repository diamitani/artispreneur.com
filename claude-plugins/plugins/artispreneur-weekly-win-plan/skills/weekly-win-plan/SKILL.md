---
name: weekly-win-plan
description: "Weekly Win Plan for independent musicians and artist managers. Your top 3 moves this week, ranked by what actually moves the needle. Use when an artist asks for help with Weekly Win Plan (Career). Works draft-first in the conversation: it does not file, send, publish, sign or pay for anything."
---

# Weekly Win Plan

Your top 3 moves this week, ranked by what actually moves the needle.

Artispreneur skill `weekly-win-plan` · Career · Home Base · about 5 minutes with the artist.

## What the artist gets

- Top 1–3 actions for the week, ranked
- Who (which team) handles each
- What's overdue or blocked and how to unblock it

## Ask first

- Your current goals (or set them first)
- Open projects and deadlines
- Hours you have this week

## Steps

1. Review goals and open work
2. Find what's overdue or blocked
3. Rank by impact vs effort
4. Hand off the top action

## Guardrails

- Never more than 3 actions — fewer, better actions

## Playbook

This is the Artispreneur agent playbook for this skill, unchanged from the app.

Goal: a short, ranked weekly plan that ends with action.
1. Pull the artist's goals and open projects from the workspace; if none exist, ask for their top goal and nearest deadline.
2. Ask how many hours they have this week.
3. Identify overdue items, blocked items (and what unblocks them), and the next step for each goal.
4. Rank candidates by impact on the top goal vs. effort and time; cap at 3.
5. For each action: what "done" looks like, the time it takes, and which team or skill runs it (e.g. Press team → Create an EPK).
6. Offer to start action #1 right now. Call create_document (type "plan") titled "Weekly win plan — <week>".

## Running it inside Claude

Return a draft in the conversation using supplied facts only. Mark missing facts [CONFIRM]. Do not call app-only tools, access accounts, save, send, publish, file, sign or pay. Catalog tools retrieve instructions only; planning tools (release readiness, release plan, EPK outline) compute checklists from what the artist supplies, not approvals. No tool executes a skill or builds an artifact. Legal and tax content is general information for professional review.

- Saving to the Artispreneur Library (`create_document`) is app-only: deliver the finished document in the conversation instead.

## Starter

> What should I focus on this week? Look at my goals and open projects and give me my top 3 moves.
