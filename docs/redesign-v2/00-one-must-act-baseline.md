# 00 — One Must Act baseline: Artispreneur front end v2

Oct 2, 2026 · Branch `redesign/artist-record-v2` · Owner and P&L owner: Patrick Diamitani

This is the baseline (the "1") for a premium SaaS front end that stays wired to the existing backend. It follows One Must Act: define 100 → 1 → 2–99 → 0, build 0 → 1 → 2–99 → 100.

## The 100 (goal) and threshold

| | |
|---|---|
| **100** | By the 90-day review (Dec 31, 2026): 100 artists each save 3+ deliverables, 40 return in week 4, 10 pay. |
| **T (accept 99)** | 85 / 34 / 8. |
| **Verification** | Supabase counts: `desk_items` + `epk_packages` per user, weekly active users from PostHog, `profiles.tier` ≠ free. |

These are the targets from the HubSpot-for-Artists plan. They are **assumptions until Patrick confirms them** (Decision needed).

## The 1 (the whole) for this front end

The job this front end is hired for: *"Show me where my career stands, tell me the next move, and let me finish it without getting lost."*

| Item | Done when (anyone can check) | Status |
|---|---|---|
| Design System v2 "Laurel" tokens | Brand red/gold/parchment, Playfair + Inter, AA contrast; every existing screen re-skins without code changes | Done (`app/globals.css`, `tailwind.config.ts`, `app/layout.tsx`) |
| UI primitives | Buttons, cards, badges, page header, sub-nav, stat tile, progress ring, empty/notice states | Done (`components/ui/`) |
| IA v2 single source of truth | One file drives the sidebar, mobile tabs, ⌘K palette and these docs | Done (`lib/ia.ts`) |
| App shell v2 | 5 sections + Settings, collapsible sub-menus, ⌘K, mobile bottom tabs, full-height chat/desks untouched | Done (`components/shell/`) |
| Home, Record, Library, Marketplace, Agents pages | Each reads real Supabase tables; null = "unavailable", never a fake 0 | Done (`app/(app)/app/*`) |
| Legacy routes keep working | `/app/overview` → Home, `/app/agent-services` → Marketplace; every other old route renders inside the new shell | Done |
| Sign-in lands on Home | Login, password API and email-confirm default to `/app/home` | Done |
| Marketing front door | New header, homepage and footer on the brand system | Done |
| Build passes | `tsc --noEmit`, `next lint`, `next build` all green | Done (Oct 2) |
| Production check | 3 fresh test accounts reach Home → run a skill → see it in Library | **Open — needs a Vercel preview with real env** |

**W = 9 / 10 = 0.9.** Per the Law of the Whole, no multiplier work (new features, campaigns) until the production check passes. That is the first Necessity below.

## The 2–99 (multipliers) and when they join

| Multiplier | Adds | Joins | Verdict |
|---|---|---|---|
| Unified Library (docs + EPKs in one list) | Outputs stop being split in two places | With the 1 | **Approved — shipped in v2** |
| Artist record read model (`lib/record.ts`) | One summary every page uses | With the 1 | **Approved — shipped in v2** |
| "Updates available" on outputs | Living projects instead of redoing PDFs | After 1 | Next |
| Public share links with view counts | Each shared EPK brings new artists | After 1 | Next |
| Workflows shelf (chained skills) | Release rollout in one run | After 1 | Later (not shown in UI until it works) |
| Human services checkout | Paid human help beside agents | After 10 paying users | Later |
| 21st.dev / shadcn component installs | Animation polish | After production check | Deferred — v2 ships with zero new dependencies |

## The 0 (honest start, Oct 2, 2026)

- **Exists and works:** Next.js 14 + Supabase + Stripe + RevenueCat app, 60+ API routes, 33 skills, 6 desks, EPK builder with readiness score, catalog, directory (53,612 listings), Academy.
- **Was broken in the front end:** 12+ menu items, two competing themes (DM Sans "Signal" vs. the brand guide's Playfair/red/gold), outputs split between desks and EPKs, `--font-display` never defined (headings fell back to system sans).
- **Assumptions:** production env vars match `.env.example`; migration 014 (`epk_packages`) is applied in production.

## NPAO actions

| # | Action | NPAO | 5D phase | Serves | Doer | Done when |
|---|---|---|---|---|---|---|
| 1 | Open a PR from `redesign/artist-record-v2`, let Vercel build a preview | Necessity | Deployment | 1 | Patrick | Preview URL loads `/` and `/login` |
| 2 | Run the 3-account check on the preview (sign up → Home → run EPK or bio → Library) | Necessity | Debugging | 1 | Patrick | 3/3 pass, screenshots saved |
| 3 | Confirm the 100 targets and prices on the homepage | Anxiety | PreD | 100 | Patrick | Written yes in the PR |
| 4 | Merge to main | Priority | Deployment | 1 | Patrick | Production shows the new Home |
| 5 | Start "Updates available" on Library items | Opportunity | Design | 2–99 | Agent | Only after #4 |

## Measures

| Metric | Source | Today | Target at 100 | Check-in |
|---|---|---|---|---|
| Artists with 3+ saved outputs | Supabase | not measured | 100 | Weekly |
| Week-4 return rate | PostHog | not measured | 40% | Weekly |
| Paid accounts | `profiles.tier` | not measured | 10 | Weekly |
| Time from sign-up to first saved output | PostHog funnel | not measured | < 10 min | After merge |

## FPE check

- **Finish:** 9 of 10 items done; the open one is a production test, not code. 
- **Process:** IA lives in one file; docs, shell and palette read it. Repeatable.
- **Effective:** not yet measurable — needs production traffic.
