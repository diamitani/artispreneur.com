# 00 — Label Team Role Analysis

**Status:** DRAFT for Pat's review · 2026-10-05 · machine-readable twin: `roster.seed.yaml`

## 1. Inputs analysed

| Source | What it contributed |
|---|---|
| Music Industry Jobs – Master Index (snapshot 2026-09-30) | 327 live postings (50 trade-board, 262 major-label, 14 independent), each with Function, Responsibility summary and Requirement summary. This is the "what labels are actually looking for" signal. |
| Stellar Music – Head of Music LATAM (.docx) | One posting from the index above. Shows the regional / territory-growth role. |
| AGENT-SKILL-LIBRARY | 34 packaged Artispreneur skills, 15 agent definitions, 8 ROSTR-framework skills, 83 SalesGency skills. Existing skills are REUSED, not rewritten. SalesGency (GTM sales) is out of scope for a label. |
| Label Operating Resources (128 sources) | 13 categories (Label Structure, A&R/Data, Release Planning, Metadata/Codes, Rights, Royalties, Deals ...). Becomes each agent's `references/` pack, ranked by reliability tier (A industry body > B trade press/vendor > C blog). |
| Artispreneur Master Contacts | 58,387 contacts in 9 categories: Radio 36,928 · Venues 6,938 · Playlists 5,751 · Blogs 5,024 · Newspapers 2,490 · Magazines 509 · Podcasts 427 · Reviewers 262 · Press 58. Agents reach these ONLY through the directory tool, never loaded into context. |

## 2. Method

1. Normalised every posting's title and function into a role family (keyword rules, re-run in build Phase 1 and written to `agent-jobs/ROLE-MAP.csv` so every posting is traceable to an agent).
2. Stripped company-specific content (brand names, one-company tools, region-specific org charts).
3. Asked two questions per family: (a) does a 1–50 artist indie label really need this function? (b) can an AI agent do a meaningful share of it with tools plus human approval?
4. Merged duplicates (five "Marketing Manager" variants became one Release Campaign Manager) and kept roles separate where the skills differ.
5. Mapped each family onto the repo's existing 12 agents so we extend rather than fork.

## 3. Signal strength (directional posting counts, first-pass keyword clustering)

Finance and royalty accounting ≈ 27 · Creative/brand/video ≈ 25 · Sync/commercial/partnerships ≈ 24 · Label and release operations ≈ 23 · Merch/D2C/e-commerce ≈ 22 · A&R ≈ 21 · Social/community/creator ≈ 16 · Rights/licensing/copyright ≈ 15 · Campaign marketing ≈ 14 · Paid/audience/digital ≈ 13 · Data/insights ≈ 13 · Business and legal affairs ≈ 12 · FP&A/deal finance ≈ 12 · International/territory ≈ 9 · Live/touring ≈ 7 · DSP/YouTube partnerships ≈ 4 · PR/comms ≈ 2–5 · CRM ≈ 2.

These are directional, not hand-coded. The build re-runs the classification and reports exact numbers.

## 4. Marketing / A&R (KEEP) versus backend platform engineering (EXCLUDE)

Kept = functions that create or protect an artist's revenue, audience, rights or relationships. Excluded = functions that exist because a large corporation or a software platform exists.

| Excluded family (approx. postings) | Why excluded | Where the need is still met |
|---|---|---|
| Software / platform / data engineering, DevOps, security, RPA, no-code systems (≈28) | This is the Artispreneur platform itself, not an artist function. | Built in: ROSTR runtime, MCP gateway, Supabase. A hidden system layer (validator, packager, importer) is code, not a billable agent. |
| Enterprise data governance, privacy office | Corporate compliance. | Folded into `business-affairs-contracts` and `fan-crm-d2c-manager` guardrails (consent, data use). |
| HR / talent acquisition, executive admin, procurement | Corporate overhead. | Possible later "Team Builder" for sourcing freelancers (not in v1). |
| Intercompany, consolidation, controllership, shared services | Multi-entity corporate accounting. | `royalty-finance-accountant` plus CPA hand-off. |
| Corporate development / M&A, catalogue financing | Not an indie artist's day-to-day. | `finance-budget-deal-analyst` covers deal valuation at artist scale. |
| Warehouse, freight, print production | Physical operations. | Merch agent orchestrates vendors and print-on-demand. |
| Photo retouching / imaging technician | Specialist craft, outsourced. | `creative-director` briefs and QAs freelancers. |
| Learning programs, open talent-pool listings | Not a label function. | None. |

## 5. FINAL ROSTER — 25 agents (1 master + 24 specialists)

Wave 1 = launch core (9) · Wave 2 = full team (10) · Wave 3 = specialists (6).

| # | Agent id | Role (generalised) | Dept | Wave | Relationship to existing repo agent | Skills |
|---|---|---|---|---|---|---|
| 1 | `label-head` (master) | Label Head / GM | command | 1 | extends `artist-success-orchestrator` | 5 |
| 2 | `release-campaign-manager` | Release Campaign Manager | marketing | 1 | new | 5 |
| 3 | `ar-development-manager` | A&R and Artist Development | creative | 1 | extends `career-strategist` | 5 |
| 4 | `publicist-comms` | Publicist and Comms | marketing | 1 | extends `pr-manager` | 5 |
| 5 | `dsp-playlist-strategist` | DSP and Playlist Strategist | marketing | 1 | new | 5 |
| 6 | `release-ops-manager` | Release Ops and Distribution | operations | 1 | extends `distribution-manager` | 5 |
| 7 | `rights-registration-admin` | Rights and Registration | operations | 1 | extends `legal-business-setup-agent` | 5 |
| 8 | `business-affairs-contracts` | Business Affairs and Contracts | business | 1 | extends `contracts-agent` | 5 |
| 9 | `royalty-finance-accountant` | Royalty and Finance Accountant | finance | 1 | extends `finance-manager` | 5 |
| 10 | `social-content-manager` | Social and Content | marketing | 2 | extends `content-producer` | 5 |
| 11 | `digital-paid-media` | Digital and Paid Media | marketing | 2 | new | 5 |
| 12 | `creative-director` | Creative Director | creative | 2 | extends `brand-strategist` | 5 |
| 13 | `booking-live-manager` | Booking and Live | live | 2 | extends `booking-manager` | 5 |
| 14 | `merch-commerce-manager` | Merch and Commerce | commerce | 2 | new | 5 |
| 15 | `fan-crm-d2c-manager` | Fan CRM and D2C | marketing | 2 | new | 5 |
| 16 | `radio-promo-manager` | Radio and Promotions | marketing | 2 | extends `outreach-manager` | 4 |
| 17 | `day-to-day-manager` | Day-to-Day Manager | command | 2 | extends `01_Day_to_Day_Manager_Soul.md` | 4 |
| 18 | `finance-budget-deal-analyst` | Budget and Deal Analyst | finance | 2 | new | 5 |
| 19 | `data-insights-analyst` | Data and Insights Analyst | data | 2 | new | 4 |
| 20 | `fan-community-manager` | Fan Community and Street Team | marketing | 3 | new | 4 |
| 21 | `brand-partnerships-sync-manager` | Brand Partnerships and Sync | commerce | 3 | new | 4 |
| 22 | `territory-growth-manager` | Territory and International | marketing | 3 | new | 4 |
| 23 | `artist-brand-manager` | Artist Brand and Relationship | command | 3 | new | 3 |
| 24 | `ar-ops-coordinator` | A&R and Studio Ops | creative | 3 | new | 3 |
| 25 | `web-presence-manager` | Web and Digital Presence | marketing | 3 | extends the existing website-agent | 3 |

**Totals:** 113 skills (51 reuse existing repo skills, 62 new), 333 core workflows, 31 skills flagged as requiring human approval (external send, legal or financial artifact, spend).

## 6. How job-posting bullets become agent parts

| Posting content | Becomes |
|---|---|
| Role title and function | Agent (generalised name, company names removed) |
| "Responsibilities" fragments | Skills (one fragment = one skill; grouped when they share inputs and outputs) |
| "Requirements" fragments | Agent knowledge needs (`references/`) and tools (e.g. "advertising platform skills" becomes Meta/TikTok/YouTube Ads connectors) |
| Verbs repeated across many postings ("coordinate", "report results", "maintain records") | Shared workflow steps: intake, draft, approval, execute, log, report |
| Seniority differences | One agent; seniority becomes an autonomy level: `draft_only`, `approve_to_send`, `auto_within_caps` |

## 7. Open decisions (defaults chosen; override any)

1. **Price.** The repo already locks the Label tier at $99/mo per seat with token usage billed separately (`lib/tiers.ts`, `lib/products.ts`). Default: reuse it and treat "$100/month + API fees" as that same tier, not a new SKU.
2. **Folder name.** `agent-jobs/` (kebab-case like the rest of the repo) rather than "agent jobs" with a space.
3. **No automatic production deploy.** The build ships behind `LABEL_AGENTS_ENABLED` and the `label` tier. Stripe live price IDs are currently `null` in `lib/products.ts`, so the real launch step needs your go-ahead.
