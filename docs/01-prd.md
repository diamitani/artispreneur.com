# 01 — Product Requirements Document

**Product:** Artispreneur.com v1 · **Tagline:** Art Means Business · **Last updated:** 2026-09-14

## 1. Problem

Independent artists run a business they were never taught to run. They need to learn the business of music (courses), find the people who move careers (venues, curators, press, sync supervisors), get busywork done (EPK, bios, outreach, releases), and keep it all organized in one place. Today that's scattered across YouTube tutorials, spreadsheets, overpriced middlemen, and forgotten logins.

## 2. Users

**Primary: independent artists.** Unsigned or indie-label artists at every stage — from "just released my first single" to "touring regionally." Self-managing or with a tiny team. They are creative, time-poor, budget-conscious, and allergic to jargon. Never say "skills" to them — services are **departments**, like a label's services arm.

**Secondary:** managers of small indie artists who do the business work on an artist's behalf.

## 3. The 4 surfaces

| Surface | Route(s) | What it is |
|---|---|---|
| **Academy** | `/academy`, `/academy/[slug]` | 17 courses / 146 modules (HeyGen video seed data). Video up top, readable article below, checklist rail, progress tracking. Teaches the game. |
| **Directory** | `/directory` | The industry Rolodex as a **data platform** (Apollo/ZoomInfo-style): faceted search, sortable table, saved lists, paid CSV export. Contacts revealed on sign-in; export is paid. |
| **Services** | `/services`, `/services/[slug]` | Label-style artist development, AI-powered, on demand. Every card: **Preview → Use now / Download → Save to workspace**. 12 launch services (see roadmap); the rest unlock under "New in the lab." |
| **Workspace** | `/app` | Signed-in artist home: dashboard + conversational chat agent (Rostr-powered) that runs all services against the artist's catalog. The retention moat. |

**The line that ties it together:** *Learn it in the Academy. Find who in the Directory. Automate it in Services. Run it all from your workspace.*

## 4. The wedge: free Business Registration Setup package

Route: `/free`.

The acquisition loop. Every independent artist needs this; nobody wants to do it. We do it **with** them, guided and agent-assisted, free — and the account created here is what the workspace, services, and directory all attach to. This is the highest-intent moment in an artist's career: capture it.

What's inside (guided, step by step):
1. **EIN registration** — Playwright automation drives the IRS EIN application at IRS.gov/applyein during IRS hours (Mon–Fri 6am–1am ET, Sat 6am–9pm, Sun 6pm–midnight). Artist answers one question at a time, reviews, and submits. IRS charges nothing.
2. **LLC setup** — Playwright runs directly on the Secretary of State website (artist's state of choice), skipping middleman fees — artist pays only state filing fees. Guided entity choice first (LLC vs sole prop).
3. **Business bank account setup** — guided checklist: what banks require (EIN, articles of organization, ID), appointment prep, what to ask for.
4. **P.R.O. setup** — ASCAP / BMI / SESAC registration walkthrough; writer vs publisher accounts explained.
5. **Track registration & claiming** — register works with the PRO, then hunt unclaimed royalties and unmatched works (MLC).

**PII rule:** the artist stays in control — the agent fills, the artist reviews and submits. Free-package flows **never store SSN or raw PII server-side**: collect per session, shred after.

**Why free:** the artist walks out with an EIN, an LLC filing in motion, a bank checklist, PRO accounts, and claimed royalties — all inside their new Artispreneur workspace. Upsell path from here: EPK Builder ($29 one-time), Directory Pro / export, paid services.

## 5. Non-goals (v1)

- Voice/audio generation platform (Suno-type) — future pillar, not v1. Songwriting Partner is the bridge.
- Mobile apps, native features, offline mode.
- Any social feed / community features.

## 6. Success metrics

- **Acquisition:** free-package starts → completions; account creation rate at package end (target: account created on >70% of completions).
- **Activation:** % of new accounts that run a service, save a directory list, or check a course module within 7 days.
- **Engagement:** PostHog funnel per course: visited → watched → checklist-completed → saved → signed up.
- **Revenue:** EPK Builder ($29 one-time) conversions; directory CSV export purchases; service upsell after free package.
- **Retention:** weekly active workspace users; catalog records created (tracks uploaded) — the catalog is the stickiness moat.
- **Directory:** search queries, saved-list creation rate, signup conversion from hidden contact info, export purchases.
