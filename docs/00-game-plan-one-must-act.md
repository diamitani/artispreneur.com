# 00 — Game Plan: One Must Act

> **Owner:** Patrick Diamitani (founder)
> **Written:** October 1, 2026 (Day 0)
> **Exit date:** October 1, 2033 (Year 7)
> **Status:** living document. Update the scorecard (section 7) on the first of every month.

This is the master plan for Artispreneur. Every other doc in `/docs` (PRD, roadmap, runbook, launch checklist) serves this one.

---

## The equation

```
0  = where we are today (measured, not imagined)
1  = a working platform that can scale (whole and complete)
2–99 = the multipliers: partners, customers, team, investors, vendors, family, friends, God
100 = the definite goal
```

The rule: **you cannot multiply a fraction.** 0.99 × anything is still less than whole. So nothing gets multiplied (no paid acquisition, no fundraising push, no hiring spree) until Artispreneur is a true **1**. Once it is 1, every multiplier added must be chosen on purpose, because each one carries a share of the distance to 100.

The order of work:

1. Pick the end goal: definite and specific (section 1).
2. Define the 1: what has to exist for the goal to be possible (section 3).
3. Pick the multipliers you'll add once the 1 exists, and when (section 5).
4. Start from 0, today (sections 2 and 4).

---

## 1. The 100 (the goal)

| Item | Target |
| --- | --- |
| Outcome | Artispreneur Inc. acquired for **$10,000,000,000 cash** |
| Likely buyers | Meta (Facebook/Instagram), or a consortium of record labels (UMG, Sony, Warner) |
| Deadline | **October 1, 2033** |
| Revenue at exit | **$200,000,000 ARR** |
| Multiple | 50× ARR |
| Founder ownership at exit | **10%** after sharing with family, friends, employees, contractors, vendors, customers, investors, and giving |
| Founder proceeds | **$1,000,000,000** |

### What makes a 50× multiple believable

Most software companies sell for 5–15× revenue. A 50× price only happens when a buyer pays a **strategic premium**: what the company is worth *to them*, beyond its revenue. Artispreneur's premium story has to be built on purpose from Year 1:

- **The artist graph.** The largest verified dataset of independent artists: their catalog, splits, rights, career stage, and business setup. Labels pay for A&R signal; Meta pays for creator retention.
- **Catalog and rights infrastructure (Catana).** If independent artists register and manage their catalog in Artispreneur, a label acquirer gets a first look at the next generation of rights.
- **Growth rate.** Still growing 60%+ a year at $200M ARR.
- **Net revenue retention above 120%.** Customers spend more every year (artist → label seat → services).

**Rule:** every product decision should either grow ARR or strengthen one of those four.

---

## 2. The 0 (where we are, audited October 1, 2026)

### What exists and works

- A full Next.js 14 app: 42 pages and 63 API routes.
- Supabase database with 20 migrations (`supabase/migrations/001`–`018`), row-level security, auth.
- Desks (AI manager workspaces) with chat, deliverables library, export, and video render.
- Academy (courses, quizzes, certificates), Directory (industry contacts), Catalog (Catana), EPK builder, Intake roadmap, Services marketplace.
- Payments wired: Stripe checkout + webhook, RevenueCat webhook, entitlements by tier.
- Ops: CI (lint → typecheck → build), Sentry, PostHog, Resend email, admin console, runbook.
- Pricing locked by Patrick on 2026-09-18 (`lib/tiers.ts`): **Free**, **All-Access $9.99/month** (updated 2026-10-03), **Label $99/month per seat**.

### Health check run today

| Check | Result |
| --- | --- |
| TypeScript typecheck | ✅ passes |
| Lint | ✅ passes (3 image warnings only) |
| Production build | ✅ passes |
| Harness tests (`tests/harness`) | ✅ 4 of 4 pass |
| API route auth review (63 routes) | ✅ protected routes check the signed-in user; webhooks verify signatures |
| Security bugs found | **2 found, 2 fixed in this commit** (see 4.1) |

### Customers

- **3 unique customers.** This is the starting count. It stays the starting count until the 1 is reached.

---

## 3. The 1 (definition of a working platform that can scale)

Artispreneur is a **1** when every box below is checked **on production** (www.artispreneur.com), not just in code. Until then: no paid ads, no fundraising round, no hiring beyond what's needed to check these boxes.

### A. It works (the core loop)

- [ ] All 20 migrations applied to production Supabase and verified (`docs/v1-launch-checklist.md` steps 1–2).
- [ ] A brand-new visitor can: land → finish the intake roadmap → sign up → get a personalized first deliverable from their AI manager → find it saved the next day. Tested by 3 fresh test accounts.
- [ ] All 3 current customers have completed that loop and said it was useful.

### B. It takes money correctly

- [ ] Stripe in live mode. A real purchase of All-Access goes checkout → webhook → tier upgraded → features unlocked.
- [ ] Label seat purchase works with quantity > 1.
- [ ] Cancel and refund paths tested. Customer portal works.
- [ ] Pricing page, checkout, and `lib/tiers.ts` all show the same prices.

### C. It's safe

- [ ] Cross-account test passes: account B can never see account A's profile, files, desks, catalog, or chats (`v1-launch-checklist.md` step 5).
- [ ] Every production secret is set (see `.env.example`), including `CATANA_WEBHOOK_SECRET`, `STRIPE_WEBHOOK_SECRET`, `REVENUECAT_WEBHOOK_SECRET`.
- [ ] Rate limits on AI endpoints hold across all servers, not per server (see 4.2, item 1).
- [ ] Supabase backups (point-in-time recovery) turned on.

### D. It can be watched and fixed

- [ ] Sentry receiving errors from production; alert goes to Patrick's phone.
- [ ] PostHog funnel live: `intake_started → intake_completed → auth_succeeded → first_deliverable_saved → checkout_started → paid`.
- [ ] End-to-end tests of the core loop run in CI on every pull request.

### E. It proves people want it

- [ ] **10 paying customers** (any tier) who found Artispreneur without a personal favor.
- [ ] **40%+** of new sign-ups save a first deliverable in week 1.
- [ ] **25%+** of sign-ups come back in week 4.

When A through E are all checked, write the date here: **1 reached on: ____________**

---

## 4. Backend work: from 0 to 1

### 4.1 Fixed in this commit

| # | Issue | Why it mattered | Fix |
| --- | --- | --- | --- |
| 1 | Catalog import from URL (`lib/catana/ingest.ts`) used a simple text check, then a normal fetch that followed redirects and downloaded any size. | An attacker could give a public link that redirects to your cloud's internal metadata server (a classic way to steal server credentials), or send an endless file to crash the server. | Now downloads through the repo's existing hardened fetcher (`lib/catana/safe-remote-fetch.ts`): checks the real IP address on every redirect, blocks private/internal addresses, and stops at 100 MB while downloading. |
| 2 | Outbound catalog webhooks (`lib/catana/webhook.ts`) were signed with a public default password when `CATANA_WEBHOOK_SECRET` was missing. | The default is visible in the code, so anyone could forge "signed" events to a customer's system. | Webhooks now refuse to send until a real secret is set. Secret added to `.env.example` with instructions. |

### 4.2 Still open (in order)

| # | Item | Who | Size |
| --- | --- | --- | --- |
| 1 | **Global rate limiting.** `lib/rate-limit.ts` keeps counters in each server's memory, so on Vercel the real limit is "limit × number of servers." Daily token budgets *are* global (Supabase), which caps the money risk, but per-minute abuse protection isn't. Move buckets to Supabase or Upstash Redis. | Engineer | 1–2 days |
| 2 | **Admin access by hardcoded email list** (`app/api/admin/*`). Works for one founder, but the 2nd team member requires a code change. Add a `role` column on `profiles` and check that. | Engineer | 1 day |
| 3 | **Apply migrations 013–018 to production** and run the 7-step launch checklist. | 🔑 Patrick (with engineer) | 1 day |
| 4 | **Confirm Stripe prices match `lib/tiers.ts`** ($99/yr All-Access, $99/mo/seat Label) and test a live purchase end to end. | 🔑 Patrick | ½ day |
| 5 | **End-to-end tests in CI** for signup → intake → first deliverable → checkout (Playwright; the CI file already has the stub). | Engineer | 2–3 days |
| 6 | **Repo cleanup.** Remove non-app files from the web repo: PDFs, `.zip`, `.skill`, `test.txt`, `irs-ein-registration*/`, `jev-backend-qa-main/`. Move them to a separate "ops" repo or Google Drive. Keeps the codebase readable for new engineers. | Anyone | 1 hour |
| 7 | Replace the boilerplate `README.md` with how to run, deploy, and where the docs live. | Anyone | 1 hour |

🔑 = needs Patrick's account access or a pricing/business decision.

### 4.3 Product roadmap after 1

| Quarter | Theme | Ships |
| --- | --- | --- |
| **Q4 2026** | **Reach 1** | Everything in sections 3 and 4.2. |
| Q1 2027 | Activation | Saved projects and deliverable history across devices; most-failed job-to-be-done fixed (from feedback data). |
| Q2 2027 | Label wedge | Label roster dashboard, team seats, consolidated royalty view: the $99/seat plan becomes the revenue engine. |
| Q3 2027 | Catalog as moat | Catana: every artist registers catalog, splits, and ISRCs. DSP import. This is the data labels will pay a premium for. |
| Q4 2027 | Marketplace | Human services marketplace (vetted pros), take rate on every booking. |
| 2028 | Distribution partners | Integrations with distributors, PROs, and labels; first label pilot as a paying enterprise customer. |
| 2029–2030 | Platform | Public API, partner apps, international (Lagos, London, São Paulo, Seoul). |
| 2031–2033 | Strategic position | Become the operating system for independent music, with deep relationships with the likely acquirers. |

---

## 5. The multipliers (2–99)

A multiplier only gets added after the 1 exists, except where it's needed to *reach* the 1. Choose carefully: each one carries part of the distance to 100.

| Order | Multiplier | Why | When |
| --- | --- | --- | --- |
| **2** | **Technical co-founder or lead engineer** | You're a self-taught builder. The single highest-leverage addition is someone who owns code quality, so you can own customers, sales, and vision. Offer real equity (vested over 4 years). | **Now.** Needed to reach 1. |
| 3 | **Design-partner customers (10)** | Artists and 2–3 small labels/managers who use it weekly and tell you the truth. | Now → Q1 2027 |
| 4 | **Advisors (2–3)** | One music-industry executive (label/publishing), one SaaS operator who has scaled past $10M ARR. Small equity (0.25–1%). | Q1 2027 |
| 5 | **Pre-seed investors / angels** | $500K–$1.5M to fund 18 months. | After 1 is reached |
| 6 | **First hires** | Customer success (artist-facing), growth marketer, 2nd engineer. | After pre-seed |
| 7 | **Channel partners** | Distributors, PROs, music schools, artist collectives. | 2027–2028 |
| 8 | **Institutional investors** | Seed → Series A–D. | 2028–2032 |
| 9 | **Strategic relationships with acquirers** | Pilot deals with labels and Meta's creator teams *years* before a sale. Acquirers buy what they already know. | 2029 onward |
| — | **Family, friends, God** | Foundation: accountability, prayer, encouragement, and a giving commitment (consider a written pledge, e.g. a fixed % of founder proceeds, signed early). | Always |

---

## 6. The math to 100

### 6.1 Revenue path (back-solved from $200M ARR in Year 7)

Uses today's locked prices: All-Access $99/yr per artist, Label $1,188/yr per seat, plus services/marketplace/token revenue.

| Year end | Date | Paying artists | Label seats | Services & other | **ARR** |
| --- | --- | --- | --- | --- | --- |
| 0 | Oct 2026 | 3 customers | — | — | ~$0 |
| 1 | Oct 2027 | 5,000 | 400 | — | **$1M** |
| 2 | Oct 2028 | 25,000 | 2,000 | $0.1M | **$5M** |
| 3 | Oct 2029 | 70,000 | 6,000 | $1M | **$15M** |
| 4 | Oct 2030 | 160,000 | 13,000 | $3.6M | **$35M** |
| 5 | Oct 2031 | 320,000 | 25,000 | $8M | **$70M** |
| 6 | Oct 2032 | 600,000 | 42,000 | $16M | **$125M** |
| 7 | Oct 2033 | 1,000,000 | 60,000 | $30M | **$200M** |

Reality check: DistroKid serves millions of paying independent artists at a similar annual price, so 1M paying artists is ambitious but has a real comparable. 60,000 label seats ≈ 3,000 labels/management companies with 20 artists each. **The label plan is the lever:** every 1,000 label seats = ~$1.2M ARR.

### 6.2 Ownership path (to 10% at exit)

Illustrative. Real numbers depend on each round.

| Step | Gives up | Founder after |
| --- | --- | --- |
| Start | — | 100% |
| Technical co-founder | 25% | 75% |
| Option pool (employees) | 10% | 67.5% |
| Pre-seed | 10% | 60.8% |
| Seed | 20% | 48.6% |
| Series A | 20% | 38.9% |
| Series B | 15% | 33.1% |
| Series C | 15% | 28.1% |
| Series D / growth | 12% | 24.7% |
| Family, friends, giving, key people (founder's own gifts and grants) | ~14.7 points | **~10%** |

10% of $10B = **$1B**. At this price, all investor preferences convert to common stock, so 10% ownership ≈ 10% of proceeds.

---

## 7. Scorecard (update monthly)

| Date | Stage (0 / 1 / multiplying) | Customers | Paying | ARR | Week-1 activation | Week-4 retention | Team size | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 2026-10-01 | 0 | 3 | — | ~$0 | not measured yet | not measured yet | 1 | Health check passed; 2 security fixes shipped. |

---

## 8. This week (start from 0)

1. 🔑 Merge the security fixes in this branch. Set `CATANA_WEBHOOK_SECRET` in Vercel (generate with `openssl rand -hex 32`).
2. 🔑 Apply migrations 013–018 to production and run `docs/v1-launch-checklist.md` steps 1–7.
3. 🔑 Do one real All-Access purchase on production with your own card; refund it.
4. Call each of the 3 customers. Watch them use it (screen share). Write down the 3 things that confused them.
5. Write the one-paragraph pitch for the multiplier **#2** (technical co-founder) and send it to 5 people.

*One must act. The goal is set; the work starts at 0, today.*
