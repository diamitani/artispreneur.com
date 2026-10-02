# Agent Team Review — current code, October 2, 2026

Scope: the app as it stands on `claude/gallant-heisenberg-fltwi9`. Each reviewer read the
relevant code; every finding below was checked in the repo, not assumed.

## Values scorecard (what we promise artists)
| Value | Today | Score | Biggest gap |
|---|---|---|---|
| Quality | EPK engine is world-class and tested; other skills rely on LLM playbooks with no output tests | 6/10 | End-to-end skill tests on fixtures |
| Professionalism | Premium EPK output; app UI mostly consistent | 7/10 | Price inconsistency; 104 raw hex colors in components |
| Accessible | Plain-language skills, Academy, directory, free tier | 7/10 | Resources not linked from inside each skill |
| Effective | Outputs save; EPK gives next actions | 6/10 | Outputs split across two libraries; no "update" path except EPK |
| Fun | EPK live preview and readiness bar | 4/10 | No milestones or celebration moments yet |

## Findings by reviewer

| Reviewer | Finding | Severity | Status |
|---|---|---|---|
| Backend | Chat skill gate ignored free products, so all 33 free skills read "locked" after one saved deliverable | **Critical** | **Fixed** (`lib/skills/access-rules.ts`) |
| Backend | Locked-skill note quoted "$9.99/mo" | Medium | **Fixed** |
| QA | Tests existed but did not run in CI | High | **Fixed** (`npm test` in CI) |
| QA | No end-to-end test of sign-up → skill → saved output | High | Open (Phase 1) |
| Product | Skills defined in 4 places; 18 existed only outside the live catalog | High | **Fixed** — 15 promoted, 3 aliased; CI fails on drift |
| Product | Only 12 "flagship" skills were runnable; 21 showed "Lab — coming soon" with no working Run button | **Critical** | **Fixed** — all 48 runnable |
| Funnel | Project tasks linked to `/app/overview?starter=`, which nothing reads | Medium | **Fixed** — now `/app?seed=` |
| Funnel | Prices disagree: `lib/tiers.ts` $99/year vs `lib/products.ts`, `lib/content.ts`, `/start` page $9.99/mo; brand skill lists $9.99/$29.99 | High | Open — decision needed |
| UX | 12+ sidebar items; EPK, projects and desk items live in different places | Medium | Open (Phase 2 nav + workspace) |
| UX | Loading and error screens | — | OK (`app/(app)/loading.tsx`, `app/error.tsx`, `global-error.tsx` exist) |
| Design | 104 raw hex colors in `.tsx` files instead of `--ap-*` tokens | Medium | Open (sweep during Phase 2 page rebuilds) |
| Design | Brand gold `#F5C100` vs app gold `#D97706` | Low | Open — proposal in BRAND_GUIDELINES.md |
| Database | `epk_packages` has RLS; outputs split between `epk_packages` and `desk_items` | Medium | Open (migration 019 in PRODUCT_SPEC.md) |
| Security | Rate limiter is per server instance (documented in `lib/rate-limit.ts`) | Medium | Open before growth stage |
| Security | EPK HTML escaping, https-only links, sandboxed previews | — | OK (tested) |
| Backend | `/api/epk/build` spends a rate-limit token before validating required fields | Low | Open |
| Scalability | Data model holds to 1M+ with indexing and partitioning; no rewrite needed | — | OK (ARCHITECTURE.md) |
| Funnel | Only the EPK skill shows a visual preview before running | Medium | Open (Phase 2 marketplace cards) |

## Punch list
**Fixed in this round:** free-skill lock · stale price in agent note · tests in CI · EPK live preview.

**Next, in order:**
1. Decide prices (Patrick). Skills decision made: all in.
2. Deploy and run Gate 1 in production (2 skills save for a test account).
3. Build the end-to-end skill runner.
4. Migration 019 + unified library.
5. Home, Workspace, Marketplace pages, one at a time, each logged in BUILD_LOG.md.

**Package quality score: 80 / 100 — ready with assumptions** (rises above 90 after Gate 1
passes and the two decisions are made).
