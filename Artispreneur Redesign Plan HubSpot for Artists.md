# Artispreneur Redesign Plan: HubSpot for Artists

Oct 2, 2026 · @Patrick Diamitani

Artispreneur becomes a HubSpot for artists: one record per artist, with every agent, skill, project and saved output connected to it. The first job of the redesign is to make every skill load and finish every time. Nothing else multiplies until that works.

**Positioning:** Artispreneur is the System of Record and Agent of Record for independent artists, labels and managers. It holds the definitive record of an artist's career, and its agents act on that record to produce world-class work. The goal is to be the number one place an artist runs their business.

**Core values (what we are to artists):**

| Value | Promise | Proof in the product |
| --- | --- | --- |
| **Quality** | Every output is world-class | QA gates, no invented facts, readiness score of 90+ for "Label-Grade" |
| **Professionalism** | Artists look like pros, and we deliver like one | Premium design, real contact details, no placeholders, mentor voice |
| **Accessible** | The industry, brought closer and made understandable | Plain language, Academy lessons and resources inside every skill, WCAG 2.2 AA, a free tier |
| **Effective** | A real result, not more content | Every skill ends in a saved, usable deliverable and a next action; we measure outcomes |
| **Fun** | It's already hard out here; this part should feel good | Live previews, visible progress, milestone moments, no busywork |

Every feature in this plan must pass all five before it ships. The full architecture package is in the repo at `docs/redesign/`.

## One Must Act scorecard

| Part | Definition |
| --- | --- |
| **100 (goal)** | By the 90-day review: 100 artists each finish 3 or more deliverables, 40 return in week 4, and 10 pay. Accept 99 at 85 / 34 / 8. |
| **1 (the whole)** | One artist signs up, picks a skill from the marketplace, the skill loads, the agent finishes the deliverable, it saves to their workspace, and they can reopen, update and share it the next day. All 33 skills pass this path. |
| **0 (today)** | 42 pages, 33 skills, 6 desks and a working EPK builder. But skills come from 4 separate sources, and a bug locked all 33 free skills after one use (fixed in this change). See the audit below. |
| **Next action** | Ship the skill-loading fix, then run the automated skill test on all 33 skills in production. Owner: Patrick (approve and deploy). Proof: test report shows 33 of 33 pass. |

**Multipliers, and when they join:**

| Multiplier | What it adds | Joins | Decision |
| --- | --- | --- | --- |
| Unified workspace (artist record) | Every output, contact and project in one place | With the 1 | **Now** |
| Marketplace with saved outputs | Skills, workflows and services people can find, run and reuse | With the 1 | **Now** |
| Agents (desks) on the record | Agents that already know the artist's facts | After 1 | Next |
| Living projects (EPK model) | Outputs that update instead of being redone | After 1 | Next |
| Sharing and public pages | Each shared EPK or profile brings new artists | After 1 | Next |
| Progress, streaks and rewards | Reasons to come back, tied to real career progress | After 1 | Later |
| Workflows (chained skills) | Multi-step jobs like a full release rollout | After 1 | Later |
| Human services marketplace | Paid human help beside the agents | After 10 paying users | Later |
| Voice, new connectors, paid ads | Reach | After the 100 is in sight | **Deferred** |

## Reality audit (the 0)

The parts exist, but they don't yet work as one system. Skills are defined in four places, and the app is organized by feature rather than around the artist. Every finding below comes from reading the code on October 2, 2026.

| Area | Today | Status |
| --- | --- | --- |
| Pages | 42 pages: marketing site, app console, Academy, directory, catalog, EPK, desks, projects | Works |
| App menu | 12+ items: Chat, Desks, Projects, Academy, Overview, Profile, EPK, Agent Services, Directory, Connections, Catalog, Settings | Too many doors |
| Live skills | 33 skill packages in `lib/skills/catalog.ts`, loaded by the agent's `use_skill` tool | Works (after fix) |
| Skill sources | 4 separate lists: the catalog (33), the products list (36), the ROSTR registry (51), and skill folders (52). 18 skills appear in the registry and folders but are not in the live catalog. | **Out of sync** |
| Skill access | All 33 skills are priced free, but the chat agent's access check ignored that. After one saved deliverable, every skill read as locked. | **Bug, fixed** |
| Prices | Pricing says All-Access is $99/year; 3 places in the code still say $9.99/mo | Inconsistent |
| EPK builder | Design System v2, 5 templates, readiness score, quality checks, 11 tests | Works |
| Saved outputs | EPKs save to `epk_packages`; other deliverables save to desk libraries | Split in two |
| Projects | Asana-style project pages exist, but they are not linked to skills or outputs | Disconnected |
| Tests | Engine, skill-loading and One Must Act tests pass and run in CI; no end-to-end test of sign-up → skill → saved output | Gap |

**What this means:** the 1 is close. The pieces are built, but a new artist can't move from "I need X" to "X is done and saved in my workspace" without hitting a fork, a duplicate or (until today) a lock.

## Jobs to be done

Artists don't come for "AI agents." They come to get a specific career task done, and they stay when it keeps their whole career organized. Agents are how the work gets done, not what we sell.

| Job | Trigger | Struggle today | Done when | Feeling we want |
| --- | --- | --- | --- | --- |
| **Get a deliverable done** (EPK, bio, split sheet, EIN) | A booking, release or deadline | Templates are generic; hiring is expensive | Finished, accurate, saved and shareable in one session | "That was easy, and it's actually good." |
| **Keep my career organized** | Too many tabs, notes and DMs | Contacts, files and plans are scattered | One place shows my record, projects, contacts and next steps | "I'm in control." |
| **Keep my materials current** | A new release, show or press hit | Every update means redoing the PDF | Update one fact and every output that uses it refreshes | "My stuff is always ready." |
| **Reach the right people** | Pitching venues, press or playlists | Don't know who to contact or what to send | Targets chosen, pitch sent, follow-up tracked | "I'm moving forward." |
| **Know what to do next** | Stalled momentum | Don't know what matters most | A short, ranked list of next actions tied to a goal | "I know my next move." |

## Product model: HubSpot for artists

HubSpot works because every tool reads and writes one contact record. Artispreneur does the same with one **artist record**. The marketplace, agents, library and sharing all sit on top of it, so agents never ask for facts twice and outputs never go stale.

&#91;embedded content: product model · 4 working parts on 1 artist record\]

Agents are a feature inside this system, not the whole product. The record and the library are what make an artist stay.

## Site map and core flow

The whole app moves an artist through one loop: pick a goal, run a skill, save the result, share or update it, and come back for the next action. The current 12+ menu items fold into 5.

&#91;embedded content: site map · core flow and 5-item navigation\]

Shared EPKs and profiles are a front door too: a booker or another artist who opens a shared link sees "Made with Artispreneur" and can start at sign-up.

## Marketplace, saved outputs and living projects

One marketplace holds everything an artist can run, and everything they run lands in one library. The EPK builder is the model: a structured form, a reliable engine, a visual preview, a readiness score, and an output that can be updated instead of redone.

**Three shelves in one marketplace:**

| Shelf | What it is | Example | Runs as |
| --- | --- | --- | --- |
| **Skills** | One job, one deliverable | Create an EPK, write a bio, split sheet | Form + agent, about 5–25 minutes |
| **Workflows** | Several skills chained toward one goal | Release rollout: plan → bio refresh → EPK update → pitch emails | Steps that run in order, each one saved |
| **Services** | A human expert, booked through the platform | Mix review, legal check, PR campaign | Request → quote → delivery into the library |

**Every marketplace card shows the same five things:** what you get (with a visual preview of the output), the time it takes, what you need ready, the price (or "Free"), and one button: **Run it**.

**Every output becomes a living project:**

1. **Saved automatically** to the artist's library, tagged with the skill, the date and the version.
2. **Built from the artist record**, so facts like the name, links and latest release fill in automatically.
3. **Updatable:** when a fact changes, the project shows "2 updates available" and rebuilds in one click. The old version is kept.
4. **Shareable:** a public link with view counts, plus downloads (PDF, HTML, Word).
5. **Scored:** a readiness score and next actions, as in the EPK builder.

**Visual previews:** each skill's card and run page show a sample of the finished output before the artist starts. For the EPK, that's the Design System v2 template with sample content. The preview page added in this change is the first one.

## Desire and incentive (the healthy kind)

People come back because the product moves their career forward, not because it nags them. Every finished deliverable powers two loops: one that shows the artist their own progress, and one that brings new artists in through what they share.

&#91;embedded content: desire and incentive · two loops around one finished deliverable\]

**Incentives that build desire:**

- **Visible progress:** a readiness score and stage on every project (already live for EPKs), plus a career stage on Home.
- **Milestones that mean something:** "First EPK shared," "Release kit complete," "First booking pitch sent." Each one is tied to a real action.
- **Proof it's working:** "Your EPK was viewed 14 times this week" is the strongest reason to return.
- **Earned rewards:** referral credit is granted only after the referred artist saves a deliverable.
- **Fresh value:** "2 updates available" when a new release or show makes an output out of date.

**Rules that keep it positive:**

- No streak-shaming, fake countdowns or guilt messages.
- At most 1 email or notification a week unless the artist turns on more.
- Rewards come from career progress, not time spent in the app.
- Every metric shown is real. No invented views or fake social proof.

## Ease of use, adaptability and accessibility

The test for every screen: a first-time artist on a phone finishes the main action without help. These standards apply to every page.

**Ease of use**

- **5 menu items, not 12:** Home, Workspace, Marketplace, Agents, Settings. Directory, Catalog and Academy move into Workspace or the Marketplace.
- **One primary button per screen**, worded as the outcome ("Build my EPK", not "Submit").
- **Forms before chat** for anything with known inputs. Chat stays available for questions and edits.
- **Prefill from the artist record**, so no one types their name or links twice.
- **Time to first value under 10 minutes:** sign up → pick a goal → first finished deliverable.

**Adaptability**

- **The home screen changes with the artist's stage:** new artist (setup checklist), releasing (rollout), touring (booking), business (LLC, taxes).
- **Same skill, different outputs:** templates by audience, as the EPK has with booking, media and brand.
- **Works for managers too:** switch between artists, with one record each.

**Accessibility (WCAG 2.2 AA)**

- Contrast of at least 4.5:1 for body text; visible focus rings; every action reachable by keyboard.
- Alt text on every image; labels on every field; errors explained in words, not color alone.
- Respects reduced-motion settings; no autoplay audio; text resizes to 200% without breaking.
- Plain language, readable at an 8th-grade level. Every page works at 390px wide.
- Every page has loading, empty, error and success states.

## Making every skill work and load

A skill "works" only when it passes the same five checks, automatically, on every change. One source of truth, one contract, one test.

**1. One source of truth.** The live catalog (`lib/skills/catalog.ts`) is the only list the app and agent read. The ROSTR registry, skill folders and downloadable SKILL.md files are generated from it, never edited by hand. The 18 skills that exist only in the registry are either promoted into the catalog (with a playbook and a test) or archived.

**2. One contract per skill.** Every skill declares:

| Field | Purpose |
| --- | --- |
| `slug`, `name`, `price` | Identity, and a link to its product |
| `inputs` | What the form asks for, with which ones are required |
| `playbook` | The agent's step-by-step instructions |
| `tools` | The tools it may call (allowlisted) |
| `output` | What gets saved, and its type: document, EPK, video or sub-agent |
| `preview` | A sample output for the marketplace card |
| `fixture` | A sample artist used to test it |

**3. Access never blocks a free skill.** The same rule decides access in billing and in chat (`lib/skills/access-rules.ts`). Fixed in this change.

**4. Automated checks on every pull request:**

- [x] Every catalog skill has a product, a full playbook, a starter, inputs and deliverables (`tests/skills-load.test.ts`)
- [x] Every marketplace card has a skill behind it
- [x] Free skills stay usable after the first run
- [ ] Every skill runs end to end on its fixture artist and saves an output (needs an AI key in CI)
- [ ] Skill pages and run pages load in a real browser without errors

**5. Live health check.** An admin page lists each skill's last successful run, failure rate and average time. Any skill that fails twice in a row gets flagged before artists notice.

## Build plan

Four phases, built page by page. Each phase ends at a gate, and the next phase doesn't start until that gate passes. Phase 1 is the 1. Phases 2–4 are multipliers.

**Phase 1: Skills work (the 1)**

| Task | Owner | Depends on | Acceptance test | Rollback |
| --- | --- | --- | --- | --- |
| Free-skill access fix | Backend agent | — | Skill tests pass; a test account runs 2 skills after its first save | Revert one commit |
| Run skill tests in CI | Backend agent | Fix | Every pull request runs lint, types, build and all tests | Remove the CI step |
| One skill catalog: archive or promote the 18 registry-only skills | Product + Backend | — | One list; folders and registry generated from it | Keep the old files |
| End-to-end skill runner on fixtures | AI/Agent engineer | CI | 33 of 33 skills save an output for the sample artist | Disable the job |
| Fix the 3 stale $9.99/mo prices | Frontend agent | Patrick confirms prices | All prices match `lib/tiers.ts` | Revert |

**Gate 1:** 33 of 33 skills pass in production, and 3 fresh test accounts finish sign-up → skill → saved output.

**Phase 2: Workspace and marketplace**

| Task | Owner | Depends on | Acceptance test | Rollback |
| --- | --- | --- | --- | --- |
| Artist record (one profile all skills read) | Database architect | Gate 1 | Skills prefill from the record; RLS cross-account test passes | Feature flag |
| Unified library of outputs (all types, versioned) | Backend | Artist record | EPKs and documents list together, with versions | Keep both old views |
| Marketplace page: skills, workflows and services shelves with previews | Frontend + Design | Library | Card → run → saved, on a phone, in under 10 minutes | Old /services page |
| 5-item navigation | UX + Frontend | Marketplace | Every old route redirects; no dead links | Old sidebar |

**Gate 2:** time to first saved output under 10 minutes; 40% of new sign-ups save one in week 1.

**Phase 3: Agents and living projects**

| Task | Owner | Depends on | Acceptance test | Rollback |
| --- | --- | --- | --- | --- |
| Agents read the artist record and library | AI/Agent engineer | Gate 2 | The agent cites real saved facts; no invented ones | Prompt flag |
| "Updates available" on projects | Backend | Library versions | Changing the latest release flags the EPK and bio | Hide the badge |
| Workflows: chained skills (release rollout first) | AI/Agent engineer | Updates | 4-step rollout finishes and saves all 4 outputs | Disable the shelf |

**Phase 4: Desire and sharing**

| Task | Owner | Depends on | Acceptance test | Rollback |
| --- | --- | --- | --- | --- |
| Public share links with view counts | Frontend + Backend | Gate 2 | Shared EPK shows views; "Made with Artispreneur" link tracked | Turn off sharing |
| Career progress and milestones | Product + Frontend | Phase 3 | Weekly return rate rises without notification spam | Hide the panel |
| Referral credit | Backend | Sharing | Credit granted only after a referred artist saves an output | Pause program |

## Review, score and next action

**Plan quality score: 78 / 100 — ready, with assumptions.** It rises above 90 once the open decisions below are made and Gate 1 passes in production.

| Area | Score | Note |
| --- | --- | --- |
| Goal clarity | 13 / 15 | 100 is measurable; the targets are assumptions until you confirm them |
| Reality audit | 9 / 10 | Read from code; production data not checked |
| Foundation integrity | 14 / 20 | The skill bug is fixed, but there's no end-to-end proof in production yet |
| Multiplier discipline | 14 / 15 | Ads, voice and new connectors deferred |
| Fit to the jobs | 9 / 10 |  |
| Execution quality | 7 / 10 | Phase 1 is partly done |
| Web architecture | 6 / 10 | Artist record and unified library not designed in detail yet |
| Evidence and governance | 6 / 10 | 20 tests now run in CI on every pull request; no production run yet |

**Review team checks (run at each gate):** product strategy, One Must Act, UX, design system, frontend, backend, database (RLS), AI/agents (no invented facts), security, QA and accessibility, scale and cost.

**Decisions needed from you:**

- [ ] Confirm the 100 targets (100 artists, 3+ deliverables each, 40 return, 10 pay).
- [ ] Confirm All-Access pricing: $99/year (per `lib/tiers.ts`) or $9.99/month.
- [ ] Promote or archive the 18 skills that exist only in the registry. Decided: all in. 48 skills are now live and runnable, plus 257 prompts at /prompts.
- [ ] Approve the 5-item navigation: Home, Workspace, Marketplace, Agents, Settings.

**The one next action:** merge and deploy the skill-access fix, then run a test account through two skills in production. Owner: Patrick. Due: 2026-10-05. Proof: both deliverables appear in the account's library.
