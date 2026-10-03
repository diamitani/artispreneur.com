# Artispreneur Redesign — Architecture Package

**What this is:** the full SaaS Architect package for making Artispreneur the
**System of Record and Agent of Record for independent artists, labels and managers** —
a HubSpot for artists, where one artist record connects every agent, skill and saved
output. Core values: **Quality, Professionalism, Accessible, Effective, Fun.** Written October 2, 2026, from the code as it stands on branch
`claude/gallant-heisenberg-fltwi9`.

**Read in this order**

| # | File | One-line purpose |
|---|---|---|
| 1 | [BUSINESS_OVERVIEW.md](BUSINESS_OVERVIEW.md) | The one-sheet: problem, solution, model, metrics |
| 2 | [PRD.md](PRD.md) | What we're building, for whom, and how we'll know it works |
| 3 | [SITEMAP.md](SITEMAP.md) | Every route, old → new, with redirects |
| 4 | [PRODUCT_SPEC.md](PRODUCT_SPEC.md) | Data model, APIs, components, skill contract |
| 5 | [ARCHITECTURE.md](ARCHITECTURE.md) | How the system fits together, agent folders, scale path |
| 6 | [BRAND_GUIDELINES.md](BRAND_GUIDELINES.md) | Design system for the app (and the conflicts to settle) |
| 7 | [WORKFLOW.md](WORKFLOW.md) | How to build and ship a change, step by step |
| 8 | [SETUP_GUIDE.md](SETUP_GUIDE.md) | Run it locally and deploy, for a beginner |
| 8b | [DESIGN_TEMPLATE.md](DESIGN_TEMPLATE.md) | The chosen console shell template and the rules for every page |
| 8c | [IMPLEMENTATION_PLAN.md](IMPLEMENTATION_PLAN.md) | The work breakdown, status and what is not in scope yet |
| 9 | [BUILD_LOG.md](BUILD_LOG.md) | Page-by-page progress ("it is good" checkmarks) |
| 10 | [REVIEW.md](REVIEW.md) | Agent-team review of the current code, with fixes and punch list |

**Companion docs** (already in `/docs`, still valid): `00-game-plan-one-must-act.md`
(the company 100/1/0), `03-system-architecture.md`, `07-agent-skills-architecture.md`,
`v1-launch-checklist.md`. The plan doc *Artispreneur Redesign Plan: HubSpot for
Artists* (shared separately) is the narrative version of this package.

**Presentation:** `presentation/Artispreneur_Redesign_Presentation.pdf` (15 slides, brand-styled). Edit `presentation/deck.html`, then run `node docs/redesign/presentation/render.mjs` to rebuild the PDF.

**Download pack:** `GET /api/skills/export-all` (signed-in) builds `artispreneur-everything.zip` from `lib/export/pack.ts`: every skill and prompt, a ChatGPT Custom GPT setup, Claude/Cursor skill folders and a generic AGENTS.md. Prompts alone are public at `/api/prompts/export?format=md|csv|json`. Rebuild the bundled portable skills with `npm run export:build`.

**Secrets:** never write real keys in any of these files. Keys live in Vercel and
Supabase dashboards and in your local `.env.local` (git-ignored). `.env.example`
lists every variable name.
