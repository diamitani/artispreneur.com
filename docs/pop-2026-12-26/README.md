# POP plan: Artispreneur for artists, managers and labels

> 2026-12-26. Owner: Patrick Diamitani. Read this page first; the rest is reference.

## Intent brief

**Ask:** treat Artispreneur as my own business, plan the next stretch from landing page to agent backend, and build the next version that is useful, sellable and ready for production.

**Market:** independent artists (today), managers and labels (next).

**Answer:** build the thing a manager would pay for. The label tables existed, but nobody could create a roster, invite an artist or agree to share anything. This version makes that work from start to finish, behind a switch that is off.

**Why this first:** one manager brings several artists, so each sale brings more users than selling to artists one by one. It also reuses the catalog, splits, contracts and royalty checks artists already have.

## What was built

| Area | What works now |
|---|---|
| Landing page | `/for-managers`, with a real check a visitor can run on one song |
| Dashboard | `/app/label-os`: seats, a ranked list of what to fix, copy-ready messages, invites, spreadsheet export |
| Artist consent | Invite link tied to one email; the artist picks what to share, changes it or leaves in Settings |
| Agent | Ask Artie can read the roster (`get_roster`), read-only |
| Plugins (MCP) | `list_roster`, listed only while the feature is on |
| Billing | Label seat checkout, 5 to 50 seats, behind a second switch |
| Database | Migration `069_roster_invites.sql` |

## Assumptions I made instead of asking

1. Every account gets 3 pilot seats free, matching the "3 artists" offer already on the label page.
2. Label sells from 5 seats, matching "rosters of 5 to 50 artists".
3. The platform sends no email. The manager sends the link.
4. Managers can look, not change. Editing an artist's records is a later decision.

## Decisions only Patrick can make

- [ ] Apply migration 069.
- [ ] Turn on `ROSTER_WORKSPACE_ENABLED`.
- [ ] Settle who owns the "Label OS" name and ideas (`docs/29-label-os-review.md`, section 2) before charging for it. The new pages say "roster workspace" and "Label plan", not "Label OS".
- [ ] Check the Label price against Pro. Five Label seats cost $125 a month and unlock everything Pro does at $200, with half the daily AI budget.
- [ ] Turn on `LABEL_CHECKOUT_ENABLED`, after the pilot.

## The package

| File | Use it for |
|---|---|
| [Build guide](J-build-guide.md) | What to do next, step by step |
| [Execution handoff](K-execution-handoff.md) | The prompt to paste into the next agent session |
| [Master doc](I-project-master-doc.md) | The whole project on one page, including the PRD |
| [Jobs to be done](B-jtbd.md) | Who it's for and what they're trying to do |
| [KPIs](C-kpi-tracking.md) | What to measure, and when to stop |
| [Architecture](D-architecture.md) | How the pieces connect |
