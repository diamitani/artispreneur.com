# Implementation Plan — from the presentation to shipped code

Written October 2, 2026. Source: the redesign presentation and `docs/redesign/*`.
Method: One Must Act. Do the 1 first (skills work, an artist can finish and keep a
deliverable), then add multipliers one at a time, each behind a gate.

## Status: tasks 1–9 done (October 2, 2026)
Verified: 30 automated tests, typecheck, lint, production build, redirect checks, and
screenshots of Home, Workspace and Marketplace on desktop and phone. **Not verified:** the new
pages signed in against real data (needs a deployed environment), and the "Run" path of any skill.
Design template choice: see `DESIGN_TEMPLATE.md`.

## What "done" means for this pass
Slides 7, 9, 11 and 12 of the presentation, as far as they can be built and **verified
without production access**. Anything that needs a database change, an AI key or your
decision is listed under "Not in this pass" so nothing is claimed that isn't true.

## Work breakdown

| # | Task | Phase | Owner | Depends on | Acceptance test | Rollback |
|---|---|---|---|---|---|---|
| 1 | **Unified library**: one list of every saved output (desk documents + EPKs) with kind, title, date, source, link | 2 | Backend | — | `tests/library.test.ts` maps both sources, newest first, no private fields leak | Delete `lib/library/` |
| 2 | **Library API** `GET /api/library` (signed-in owner only) | 2 | Backend | 1 | Returns 401 signed out; rows filtered by user id | Delete the route |
| 3 | **Home** `/app/home`: One Must Act stage, 5-item foundation checklist, next 3 actions, recent outputs | 2 | Frontend | 1 | `tests/home.test.ts`: whole foundation → multiplier actions; broken foundation → foundation actions only | Redirect `/app/home` back to `/app` |
| 4 | **Workspace** `/app/workspace`: tabs Library · Artist record · Projects · Catalog | 2 | Frontend | 1 | Page builds; every tab renders an existing, working component | Remove route; old pages untouched |
| 5 | **Marketplace** `/app/marketplace`: skills (all 48), prompts, Academy, "Services" shelf | 2 | Frontend | — | Old `/app/agent-services` redirects here; browser check | Remove redirect |
| 6 | **5-item navigation**: Home · Workspace · Marketplace · Agents · Settings; old routes redirect (not deleted) | 2 | Frontend | 3, 4, 5 | No dead links (grep + browser); every old route redirects | Restore old `SECTIONS` array |
| 7 | **Skill contract test**: every skill's desk exists, tools are allowlisted, steps and guardrails present | 1 | QA | — | `tests/skills-load.test.ts` extended, runs in CI | Remove test |
| 8 | **Post-login landing** goes to Home instead of Overview | 2 | Frontend | 3 | Intake and onboarding push to `/app/home` | Revert two strings |
| 9 | Docs: sitemap, build log, review updated to match reality | — | PM | all | Files match shipped routes | — |

## Order of work (one "day" at a time; each ends with checks)
1. Plan (this file).
2. Library module + tests (1, 2).
3. Home logic + tests (3).
4. Pages: Home, Workspace, Marketplace (3, 4, 5).
5. Navigation + redirects + landing (6, 8).
6. Skill contract test (7).
7. Typecheck, lint, tests, production build, browser check of new pages.
8. Docs and commit.

## Not in this pass (and why)
| Item | Why it waits |
|---|---|
| Migration `019_library.sql` (versions, "updates available", share links) | Changes the database; the unified library works from existing tables, so it is not needed to ship the new flow. Do it in Phase 3 with your go-ahead to apply it |
| End-to-end skill runner (each skill actually runs with the AI) | Needs an AI key in CI |
| ~~Price strings~~ | **Done October 3, 2026:** All-Access is $9.99/month everywhere (code, checkout interval, copy, emails, agent instructions) |
| Workflows shelf, human Services checkout | Later phases per the plan |
| Share links, milestones, referral credit | Phase 4 |

## Gates
- **Gate 1 (Phase 1):** 48 of 48 skills pass in production + 3 fresh accounts finish sign-up → skill → saved output. *Needs you to deploy.*
- **Gate 2 (Phase 2):** first saved output in under 10 minutes; 40% of sign-ups save one in week 1. *Needs real users.*

## Five-value check for every page in this pass
Quality (works, tested) · Professionalism (consistent tokens, real data only) ·
Accessible (plain words, keyboard, labels) · Effective (every page ends in an action) ·
Fun (progress and next steps visible).
