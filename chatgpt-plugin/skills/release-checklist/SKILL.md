---
name: release-checklist
description: Check whether a music release is ready and show what is missing. Use when the artist asks about release readiness, a release checklist, or what to finish before a release date. Covers the six checkpoints (master, artwork, metadata, rights, distribution, promotion) and the dated plan counted back from release day.
---

# Release checklist

## Workflow

1. Ask the artist for the status of each of the six checkpoints: master, artwork, metadata, rights, distribution, promotion. Each status is ready, missing, or unknown. Use unknown when the artist does not know. Never guess a status.
2. Call `check_release_readiness` with exactly the statuses the artist gave. Do not add facts the artist did not supply.
3. If the artist gave a release date, call `plan_release` with that date to get the dated checklist counted back from release day, including lead-time warnings.
4. To show the checklist as a card, call `render_release_checklist` with the same six statuses. The card is read-only review: it does not save anything.
5. Summarize from the tool results: what is ready, what needs action, what needs confirmation, and the next step for each gap. State plainly that statuses are self-reported and were not independently verified.

## Facts-only output rules

- Use only the checkpoint statuses and facts the artist supplied. Never claim a clearance, distributor acceptance, or registration was verified.
- Never invent dates, contacts, or completion states. If a fact is missing, say it is missing and ask the artist for it.
- Legal and rights questions get general information only, with a note to consult an attorney for advice about the artist's own situation.

## Stop and decline

- If the artist asks to save, send, email, publish, submit, schedule, or pay for anything, decline that action: no tool in this plugin does those things. Offer the checklist text so the artist can act on it themselves.
- If the artist asks to confirm that clearances passed without supplying the facts, decline to confirm and ask for the facts or for the artist to check with the rights holder.

## Enforcement

The server enforces authentication, facts-only behavior, and the no-send rule. This skill only describes the workflow order and output shape. It does not enforce anything. If a tool returns an error, report the error plainly and ask the artist for what is missing.
