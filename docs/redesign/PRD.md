# PRD — Artispreneur Redesign (HubSpot for Artists)

| Field | Value |
|---|---|
| Product | Artispreneur web app |
| Version | 2.0 (redesign) |
| Status | Draft — Phase 1 in progress |
| Owner | Patrick Diamitani |
| Last updated | 2026-10-02 |

## Goals
1. **Every skill works and loads** — 33 of 33 skills finish and save for a test artist, checked automatically.
2. **One place for the artist's business** — record, outputs, projects and contacts in one workspace.
3. **Finish fast, come back for real reasons** — first saved output in under 10 minutes; returns driven by progress and updates, not nagging.

**Positioning:** Artispreneur is the System of Record and Agent of Record for independent
artists, labels and managers. Every feature must strengthen the record or act on it.

**Values as acceptance criteria — a feature ships only if it passes all five:**
| Value | Ship check |
|---|---|
| Quality | Output passes its QA gates; no invented facts; readiness shown |
| Professionalism | Looks premium on desktop and phone; copy is mentor-voiced, no hype or filler |
| Accessible | WCAG 2.2 AA; plain language; links to the Academy lesson or resource behind it |
| Effective | Ends in a saved, usable result and a next action; success is measured by outcome |
| Fun | At least one moment of delight (live preview, progress, milestone); no busywork steps |

**Non-goals (this version):** voice, paid ads, new connectors, a mobile app, human-services checkout (Phase 4+).

## Personas and user stories

**Maya — independent artist (primary).** Releases singles, books her own shows, no team.
Pain: redoing her EPK every release; doesn't know what to do next.
- As Maya, I want to build an EPK from facts I already entered so that I can pitch a venue today.
- As Maya, I want my EPK and bio to tell me when they're out of date so that I never send old material.
- As Maya, I want a ranked list of next actions so that I know what moves my career this week.

**Dre — producer/songwriter building a business.** Needs an LLC, EIN, split sheets.
Pain: legal/business tasks feel risky and confusing.
- As Dre, I want a split sheet I can send for signature so that every collaboration is documented.
- As Dre, I want step-by-step EIN and LLC guidance so that my business is set up correctly.

**Tasha — manager with 4 artists (Label tier).**
- As Tasha, I want to switch between artist records so that each artist's outputs stay separate.

## Features

### Core (MVP of the redesign)
| Feature | Description | Priority | Status |
|---|---|---|---|
| Free skills never lock | Chat access matches billing | P0 | Done |
| Skill tests in CI | Every skill has product, playbook, starter, inputs, outputs | P0 | Done |
| One skill catalog | Registry and folders generated from `lib/skills/catalog.ts` | P0 | Not started |
| End-to-end skill runner | Each skill runs on a fixture artist and saves an output | P0 | Not started |
| Artist record | One profile every skill and agent reads | P0 | Partly exists (`profiles`, `artist_assets`, intake) |
| Unified library | All outputs (docs, EPKs, videos) listed together with versions | P0 | Split across `desk_items` and `epk_packages` |
| Marketplace shelves | Skills / Workflows / Services with visual previews | P1 | Skills shop exists (`/services`) |
| 5-item navigation | Home, Workspace, Marketplace, Agents, Settings | P1 | Needs approval |
| Readiness + next actions | One Must Act score on every project | P1 | Live for EPKs |

### Future
| Feature | Target version |
|---|---|
| "Updates available" on outputs | 2.1 |
| Workflows (release rollout first) | 2.1 |
| Share links with view counts | 2.2 |
| Milestones and referral credit | 2.2 |
| Human services marketplace | 2.3 |

## User flows

**Flow A — first deliverable (activation)**
1. Artist lands on `/` or a shared EPK → clicks **Start free**.
2. Signs up → system creates profile (trigger) and an empty artist record.
3. Picks a goal (release, booking, business setup) → Home shows a stage checklist.
4. Clicks a marketplace skill (e.g. Create an EPK) → form prefilled from the record, live visual preview.
5. Runs it → agent/engine builds the output → **saved to Workspace** with a readiness score.
6. Sees next 3 actions → shares, downloads or runs the next skill.

**Flow B — keep it current**
1. Artist adds a new release to the record.
2. System marks outputs that use the latest release as "update available".
3. Artist clicks **Update** → new version saved; old version kept.

## Success metrics
| Metric | Target |
|---|---|
| Activation: sign-ups saving an output in week 1 | ≥ 40% |
| Week-4 retention | ≥ 25% of sign-ups (40 of 100 active artists) |
| Skill success rate (runs that save an output) | ≥ 95% per skill |
| Time to first saved output | < 10 minutes median |

## Technical requirements
- Page load < 2s on 4G for Home, Workspace, Marketplace.
- Supabase RLS on every tenant table; cross-account test passes.
- Scales from 1 to 100k artists without a data-model rewrite (see ARCHITECTURE.md).
- Accessibility: WCAG 2.2 AA (keyboard, contrast, labels, reduced motion).

## Dependencies & risks
| Risk | Mitigation |
|---|---|
| Skill outputs vary run to run (LLM) | Structured engines for high-value skills (EPK pattern); fixture tests; QA gates |
| Four skill sources drift again | Generate all from the catalog; CI fails on drift |
| AI cost per artist | AI Gateway budgets per tier (`token_budgets`), cache, smaller models for drafts |
| Rate limits are per server instance | Move limiter to Supabase or Redis before growth stage |
| Price inconsistency confuses buyers | Single price source (`lib/tiers.ts`); remove stale strings |

## Funnel
| Stage | Entry points | Moment that matters |
|---|---|---|
| Visit | Home page, shared EPKs/profiles, directory, Academy | Sees a real example output |
| Sign up | "Start free" | No card required |
| Activate | First skill run | **Saved output** (activation event `first_deliverable_saved`) |
| Return | Next actions, updates available, view counts | Second deliverable |
| Pay | Desk agents, token capacity, Label seats | Hits a limit while getting value |
