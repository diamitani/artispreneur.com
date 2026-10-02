# Artispreneur v2 — layout plan and backend check

Design canvas (private until shared): https://claude.ai/artifact/HTheEuxrZoPEnRsNdXhNea
Artboards: v2 Homepage, v2 Workspace + skill import, v2 Directory, v2 Academy.
Every number and link in the designs comes from this repo. Anything we cannot show yet is a `[PLACEHOLDER]`.

## One Must Act framing

| | What it means for v2 |
|---|---|
| **100 — the goal** | v2 live on artispreneur.com: new homepage, workspace with skill import, premium directory, integrated academy. Build green, every public link returns 200, and a new visitor can go from roadmap → signup → first skill run. Date: [SET DATE]. |
| **1 — the whole** | One source of truth that deploys. Today the live site and `main` are **different products** (see Check 4). Nothing multiplies until this is fixed. |
| **2–99 — multipliers** | Skill import from OpenAI / GitHub / MCP, directory engagement metrics, academy → skill → desk paths. Each is added only after the whole works. |
| **0 — where we are** | The check results below. |

## Backend check (2026-10-02, branch `claude/jolly-tesla-7minie`)

| # | Check | Result |
|---|---|---|
| 1 | `npx tsc --noEmit` | **Was failing** → fixed. `lib/skills/access.ts` imported `skillAccessFor` and `SkillAccess`, which a merge (`f6f9522`) removed from `lib/skills/access-rules.ts`. Restored them next to the new `canRunSkill`. This also broke `next build`. |
| 2 | `npm test` (skills load, EPK, One Must Act) | **1 failing** → fixed. The test hard-coded 33 skills; the catalog now has 48 skills and 48 shop products, all matched. The test now checks that the two counts are equal. 17/17 pass. |
| 3 | Local `next build` + every route in the designs | Build passes. All 35 marketing, skill and academy routes return 200. `/api/directory*` returns 503 and `/app/desks` returns 500 locally only because Supabase keys are not set in the sandbox. |
| 4 | Live site (fetched via Firecrawl) | `/api/health`: ok (Supabase ✓, AI Gateway ✓, ROSTR ✗). **But the live site serves pages this repo does not have** (`/plugins`, `/how-it-works`) and shows different pricing (All-Access $9.99/mo on live vs $99/yr in `lib/tiers.ts`; 41 plugins on live vs 48 skills here). Confirm which repo/branch Vercel deploys before porting v2. |
| 5 | Directory facets on live | **Bug** → fixed. Category counts summed to exactly 1,000 of 53,612 listings. `getDirectoryFacets` asked for 10,000 rows per page; Supabase caps pages at 1,000, so the loop stopped after page one. Page size is now 1,000. |
| 6 | Directory data quality (live facets + `data/directory-sample.json`) | Not fixed (data work). The `genre` array holds description fragments ("brands", "the latest news"). Some rows have city/country swapped ("Spain" / "Barcelona"). "R&B" splits into "R" and "B". Needs a cleanup migration before a premium directory can filter by genre. |
| 7 | Agents and skills loading | All 48 skill packages load with playbooks, inputs, steps and guardrails. Every desk has skills. Every skill slug used in the designs resolves. |

## Build order

1. **Phase 0, done in this branch:** build break, stale test, facets page size.
2. **Phase 1, the whole:** decide the deploy source and the one price list. Reconcile `/plugins` and `/how-it-works` into this repo or retire them.
3. **Phase 2, homepage:** port the v2 Homepage artboard. Sections map onto existing components (`SiteHeader`, `FlagshipSkillsShowcase`, `DirectoryShowcase`, `CourseCard`, `SiteFooter`).
4. **Phase 3, directory:**
   - Clean `genre`, `city` and `state` (migration + re-import from source CSVs).
   - Add a `directory_events` table (view, save, pitch, reply) plus PostHog events, so "Views 30d", "Reply rate" and "Pitch score" are real numbers.
   - Pitch score = verification status + bounce count + genre fit + reply rate.
   - Pitch button opens a Booking Desk draft.
5. **Phase 4, academy:** learning paths that link course → skill → desk (a mapping file in `data/`), progress from `/api/academy/dashboard`, and certificates via `/api/academy/verify/[code]`.
6. **Phase 5, workspace skill import:**
   - Live today: SKILL.md upload and agent `.json` import (`/api/agent/import`), the Artist Shop, and export as a Claude Code plugin (`/api/skills/[slug]/package`).
   - To build: GitHub repo URL, OpenAI agent / GPT instructions converter, MCP server connect, and "write or paste" through the `build-a-skill` skill.
   - Every import gets a review-and-approve step before it runs.

## Where TypeSafe (`@typesafe-ai/sdk`, already a dependency) fits

Planned, not built. These are small typed judgments, not text generation:
- **Import routing:** is a pasted blob an OpenAI agent config, a SKILL.md, or plain instructions? Pick the converter.
- **Directory fit:** does this contact match the artist's genre and stage? This feeds the pitch score.
- **Academy next step:** which course or skill should this artist do next, given their intake answers?

Read the live TypeSafe docs (`docs.typesafe.ai/llms.txt`) before building any of these.
