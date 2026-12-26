# Project master doc: Artispreneur roster workspace

## 1. Overview

Managers and labels see, in one ranked list, what each of their artists needs to fix: splits, ISRC codes, contracts and royalty deadlines. Artists keep their own accounts and choose what to share.

## 2. Goals

Five active rosters within 60 days of opening, then a first paid roster. Details: [KPIs](C-kpi-tracking.md).

## 3. KPI reporting

- **Platform:** the SQL in the KPI doc, run weekly. Build a dashboard only when that gets slow.
- **KPI types:** growth (new artists through invites), time saved (paperwork completed), revenue (paid seats).
- **Profit and loss owner:** Patrick Diamitani.

## 4. Features

| Layer | Now | Next | Later |
|---|---|---|---|
| Landing page | Rebuilt `/for-managers` with a live song check [N] | One page per market once real managers can be quoted [P] | |
| Dashboard | Ranked list, invites, artists, export [N] | Release check per artist [P] | Date filters, notes [O] |
| Plugins | `list_roster` over MCP [A] | Submit the new tool with the next plugin review [P] | |
| Skills | Ask Artie answers from the roster [A] | "Weekly roster review" playbook [P] | Per-artist release plans in bulk [O] |
| Agent backend | Uses the existing chat and Worker [N] | Weekly check as a durable Worker job, draft only [P] | |
| Capabilities | Look, copy, export [N] | Manager proposes a fix, artist approves [P] | Second person on a roster [O] |
| Integrations | Stripe seats, switched off [A] | Send the message through the manager's own connected Gmail, with approval [P] | Distributor and PRO imports [O] |

## 5. End users

Managers with 2 to 10 artists, labels with 5 to 50, and the artists they invite. Assume none of them are technical, and that artists open the invite on a phone.

## 6. Tech stack

- **Production:** Next.js 14 on Vercel, Supabase, Stripe, Vercel AI Gateway, Cloudflare Worker for long agent jobs.
- **Development:** the same code locally; SQL tests on a throwaway Postgres.
- **Key sheet:** every name is in `.env.example`; the values live in Vercel. This work adds two switches and no secrets.
- **Data:** `label_workspaces`, `roster_members`, `roster_invites`, `catalog_tracks`, `catalog_splits`, `artist_contracts`, `spine_findings`.

## 7. Build plan

[Build guide](J-build-guide.md).

## 8. Deployment plan

1. Merge (nothing changes for visitors except an honest new `/for-managers` page).
2. Apply migration 073.
3. Set `ROSTER_WORKSPACE_ENABLED=true` and redeploy.
4. **Rollback:** clear the value and redeploy. No data is lost.

## 9. Testing plan

| Test | Command | Covers |
|---|---|---|
| Rules | `npx tsx --test tests/roster.test.ts` | Ranking, seats, wording, spreadsheet safety |
| API | in `npm test` | Who can do what, consent, checkout |
| Database | `npm run test:roster-sql` (needs Postgres) | Consent, expiry, seat race |
| By hand | Build guide, task 3.3 | The real journey on the live site |

**Done** means all pass and a manager and an artist have completed the journey on production.

## 10. Tools and scripts

- `npm run test:each`: every test step with a summary.
- `npm run stripe:sync`: previews Stripe prices. Add `-- --apply` to create them.

## 11. Documentation needed

| Doc | Audience | Status |
|---|---|---|
| This package | Patrick, agents | Done |
| Help article: "Invite your artists" | Managers | To write after the first 3 managers |
| Privacy policy line about roster sharing | Everyone | Needed before opening beyond people you know |

## 12. Next steps

First necessity: apply migration 073 (build guide, task 3.1).

## 13. Collaborators

Owner, manager and P&L: Patrick Diamitani. Builder: Claude Code sessions. Reviewer for the ownership question: the Label OS hackathon group.

## 14. PRD

- **Problem:** a manager can't see which artist's paperwork is wrong without asking each one.
- **Solution:** one list, built from records artists agree to share.
- **In scope:** everything marked Now in section 4.
- **Out of scope:** editing for artists, collecting royalties, filing registrations, sending messages, earnings figures.
- **Success:** the KPI table.
- **Non-functional:** works at 390px wide; unshared records are never read; the artist can end access in two clicks.
- **Risks:**

| Risk | What we do |
|---|---|
| Artists don't trust it | Nothing pre-ticked, plain wording, leave any time |
| Rosters are empty because artists have no songs saved | The list says so, with a message to send |
| "Label OS" ownership dispute | Name not used on new pages; settle before charging |
| Label seats undercut Pro | Price decision before seat sales |
