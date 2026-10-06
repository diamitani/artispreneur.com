# Business Overview — Artispreneur (HubSpot for Artists)

## Elevator pitch
Artispreneur is the **System of Record — and Agent of Record — for independent artists,
labels and managers.** It holds the definitive record of an artist's career (identity,
releases, rights, contacts, deliverables) and its agents act on that record to produce
world-class work: EPKs, bios, split sheets, LLC and EIN setup, release plans. One
record, a marketplace of skills that actually finish the job, and a workspace where every
output is saved, kept current and shared. The number one place an artist runs their
business. *Art Means Business.*

## What "System of Record" commits us to
- **The record is the truth.** Every agent, skill and output reads from it; nothing is invented.
- **It is complete and current.** Facts change once; every output that uses them updates.
- **It is portable and owned by the artist.** Export everything, any time.
- **It is trusted by the industry.** Bookers, labels and press can rely on what it produces.
- **Agent of Record:** the agents act *for* the artist, on the record, with the artist's approval for anything public, paid or binding.

## Core values (from the Brand Values One-Pager)
| Value | Promise to the artist | How we prove it in the product |
|---|---|---|
| **Quality** | Outputs worth putting your name on. | Structured engines, QA gates, readiness score ≥ 90 to be "Label-Grade" |
| **Professionalism** | Delivered and presented like a real label. | Premium design system, real booking emails, no placeholders, no hype |
| **Accessible** | The industry, brought closer. | Plain English, Academy and resources inside every skill, WCAG 2.2 AA, free tier |
| **Effective** | Built to produce results, not noise. | Outcomes tracked (royalties registered, shows booked, press placed), not output volume |
| **Fun** | It is already hard out here. | Live previews, quick wins, visible progress and milestones, zero busywork |

**Our promise:** A business that works as hard as you do. **Ship test:** quality work?
professional? usable by any artist? produces a result? enjoyable to use?

## Problem
Independent artists run a small business with no staff. Their facts, files, contacts
and plans are scattered across DMs, notes and drives. Templates are generic, hiring
help is expensive, and every new release means redoing the same press kit and bio.

## Solution
| Part | What it does |
|---|---|
| **Artist record** | One source of truth: identity, links, releases, contacts, goals |
| **Marketplace** | Skills (one job), workflows (chained jobs), services (human experts) |
| **Agents** | Desks that run skills using the artist record — never inventing facts |
| **Workspace** | Every output saved, versioned, updatable and shareable |
| **Progress** | Readiness scores, stages and next actions (One Must Act) |

## Target market
- **Primary:** independent musicians, producers and songwriters doing their own business, early to mid career.
- **Secondary:** managers and small labels running several artists (Label tier).

## Value proposition
The definitive, always-current record of an artist's career, with agents that turn it into
world-class deliverables in minutes, and a clear next move — without hiring a team.

## Business model (from `lib/tiers.ts`, locked 2026-09-18)
| Tier | Price | Includes |
|---|---|---|
| Free | $0 | Profile, business-registration wizard, directory browsing, Academy previews, Artist Shop skills for signed-in members |
| All-Access | $9.99/month, cancel anytime | All 6 desk agents, 5× token capacity, directory CSV export, full Academy |
| Label | $99/month per seat | Everything in All-Access + multi-artist roster, team seats, consolidated analytics |

Token usage is billed separately. **Decided October 3, 2026:** All-Access is $9.99/month for
artists, cancel anytime; Label stays $99/month per seat.

## Competition
| Competitor | Strengths | Weaknesses | Our advantage |
|---|---|---|---|
| Generic AI chat (ChatGPT, Claude) | Flexible, cheap | No artist record, outputs not saved or kept current, invents facts | Structured skills on verified facts, saved and updatable |
| EPK builders (e.g. Presskit.to-style tools) | Polished templates | One job only, manual updates | EPK is one of 33 skills, updates from the record, readiness scoring |
| Distributors' artist tools | Built into release flow | Locked to one distributor, no business layer | Neutral, covers business, legal, PR and booking |
| Managers / consultants | Human judgment | Expensive, scarce | Agents for the routine work; human services marketplace for the rest |

## Key metrics (the 100, 90-day review)
| Metric | Target | Acceptable (99) |
|---|---|---|
| Artists finishing 3+ deliverables | 100 | 85 |
| Week-4 return | 40 | 34 |
| Paying artists | 10 | 8 |
| Time to first saved output | < 10 min | < 15 min |
| Skills passing end-to-end tests | 33 / 33 | 33 / 33 (no 99 on this one) |

## Roadmap
| Phase | Timeline | Features |
|---|---|---|
| 1 — Skills work (the 1) | Oct 2026 | Free-skill fix (done), tests in CI (done), one skill catalog, end-to-end skill runner |
| 2 — Workspace + marketplace | Nov 2026 | Artist record, unified library, marketplace shelves with previews, 5-item nav |
| 3 — Agents + living projects | Dec 2026 | Agents read the record, "updates available", first workflow (release rollout) |
| 4 — Desire + sharing | Q1 2027 | Share links with views, milestones, referral credit |
