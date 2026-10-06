![Artispreneur](../assets/brand/artispreneur_logo_96.png)

# KPI and Tracking · Artispreneur EPK Agent
**Art Means Business.** · POP artifact C · v1.0

**Labels:** baselines are *Fact* (pre-launch = 0). Targets are *Recommendation* until Pat confirms them.

## North star
**Ready kits that produce a reply:** the number of kits per month that reach `status: ready` and lead to
at least one booking, press or brand inquiry (tracked by the kit's mailto links and the artist's report).

## KPI tree

| KPI | Type | Baseline | Target (90 days after launch) | Source | Cadence |
|---|---|---|---|---|---|
| Ready kits / month | leading | 0 | 50 | `epk_submissions` where status = ready | weekly |
| Intake → ready conversion | leading | — | ≥ 60% | statuses over submissions | weekly |
| Median time intake → ready | efficiency | manual: days | < 10 min (automated part) | timestamps in state | weekly |
| First-pass gate rate (G1–G7 on first run) | quality | — | ≥ 40% | gates in state | weekly |
| Jev PASS rate on ready kits | quality | — | ≥ 90% | `_qa.json` verdicts | weekly |
| Writer cache hit rate on re-renders | cost | — | 100% | plan-hash cache | monthly |
| Model cost per kit | cost | — | < $0.10 (one Writer call) | gateway logs | monthly |
| Inquiries per published kit | outcome | — | ≥ 1 in 30 days | mailto click + artist survey | monthly |
| Kits published (approved) | outcome | 0 | 30 / month | artifacts with public URL | monthly |
| Pro conversions attributed to EPK ($29.99/mo) | revenue | 0 | 15 / month | billing | monthly |

## Execution metrics
Runs (build.py executions) · users (artists with ≥ 1 run) · requests (`/v1/build` calls) · reports (briefs
generated). All come from `epk_submissions` and service logs.

## Reporting framework
- **Platforms:** Supabase (system of record) → a dashboard page in artistepks.com/admin (HTML artifact first, Next.js later) → a monthly Excel/Sheets export for the ELT.
- **Source → display:** `epk_submissions.state.status / gates / verdict` → funnel chart; `state.engagement`, `state.copy.model` → quality and cost tiles; mailto clicks → outcome tiles.
- **Daily:** failed runs, BLOCK verdicts, service errors (alert). **Weekly:** funnel, gate failure reasons, PASS rate. **Monthly:** ready kits, inquiries, cost per kit, conversions, config-version changes.
- **Dashboard architecture:** read-only SQL views over `epk_submissions` (no PII columns), rendered as a private admin page; later embedded in the Next.js admin.

## Milestones (from the Build Guide)

| Milestone | Target | Owner | Done when |
|---|---|---|---|
| M0 Skill package v1 | Oct 2, 2026 | Claude (agent) | 14/14 tests, fixture ready/PASS ✅ |
| M1 Spec sign-off (config questions) | Oct 9, 2026 | Pat | engagement caps, min_public_count, USD, ™ check confirmed |
| M2 Service live + n8n import | Oct 16, 2026 | builder | `/v1/build` on Render/Fly; webhook returns 7 files |
| M3 Pat Dia ready | Oct 16, 2026 | Pat | email confirmed, statement + facts, Q-WRITE/rates → ready |
| M4 Intake form + kit pages on artistepks.com | Nov 6, 2026 | builder | phases 0–4 of the Build Guide |
| M5 Public launch | Nov 20, 2026 | Pat | phase 6 done; first 10 artists |

## Profit and loss ownership
**Accountable:** Patrick Diamitani, founder, Artispreneur, Inc. owns the P&L, the spec and the config
version. **Credit:** wins are reported as Artispreneur product wins (Booking Manager + Brand Manager).
**Responsibility for misses:** Pat decides on pivots. The builder agent owns build defects. The QA agent
owns detection, never fixes.
