# Build Log — "one day at a time, until it is good"

Mark a row ✅ only when it passes its acceptance test and the five-value check
(Quality · Professionalism · Accessible · Effective · Fun).

| Day | Item | Status | Proof | Notes |
|---|---|---|---|---|
| 1 | EPK engine on Design System v2 | ✅ | 11 engine tests; 3-page PDF render check | No invented facts; readiness score |
| 2 | EPK live preview in builder + `/epk-showcase/v2-preview.html` | ✅ | Typecheck, lint; preview rendered in Chromium | Sample artist until name entered |
| 3 | Free skills never lock in chat | ✅ | `tests/skills-load.test.ts` | All 33 skills were locking after one save |
| 4 | Tests run in CI | ✅ | `.github/workflows/ci.yml` runs `npm test` | 20 tests |
| 5 | omaskill + calculator | ✅ | 5 tests | Portable skill |
| 6 | One skill catalog: 15 agent-library skills promoted, 3 duplicates aliased (48 skills) | ✅ | `tests/skills-load.test.ts` (every folder + registry entry loads) | Patrick: "use all of them" |
| 6b | All skills runnable (removed "Lab — coming soon" blocks in shop, skill pages, desk launcher) | ✅ | Browser check: 0 Lab blockers; `/services/pr-campaign` shows Run CTA | Flagship = featured order only |
| 6c | Prompt Library: 257 prompts, 20 categories, `/prompts`, Run with Artie / Copy | ✅ | Prompt test; browser search check | Source: `agents/prompts/prompt-library.md` |
| 6d | Brand values one-pager → `lib/brand.ts` + agent five-question test | ✅ | Typecheck | `docs/brand/` |
| 7 | End-to-end skill runner on fixtures | ⏳ | — | Needs AI key in CI |
| 8 | Price strings match `lib/tiers.ts` | ⏳ | — | Needs decision ($99/yr vs $9.99/mo) |
| 9 | Production check: 2 skills save for a test account | ⏳ | — | **Gate 1** |
| 9b | Unified library (`lib/library`, `GET /api/library`) merging desk documents + EPKs | ✅ | `tests/library-home.test.ts` | Works from existing tables; no migration needed |
| 9c | New shell template (sidebar-08 inset) + 5-door navigation | ✅ | Browser screenshots desktop + phone; redirects checked on the production build | `docs/redesign/DESIGN_TEMPLATE.md` |
| 9d | All-Access priced at $9.99/month everywhere (checkout bills monthly; pricing, services, emails, agent text) | ✅ | Production build: /pricing shows $9.99/month, no "$99/year" left | Patrick, Oct 3. Label stays $99/mo per seat |
| 9e | "Download everything" pack: 48 skills + 2 portable skills + 257 prompts; ChatGPT Custom GPT setup, Claude plugin, generic AGENTS.md | ✅ | `tests/export-pack.test.ts`; real zip built and inspected (73 files, instructions 6,781 chars) | `GET /api/skills/export-all` (sign-in), `GET /api/prompts/export` (public) |
| 9f | Repaired merged main (duplicate access rule, mixed nav array, duplicate test script) | ✅ | tsc, lint, 21+4+29 tests, build | Parallel session merge conflict |
| 10 | Migration 019 (`outputs`, `output_versions`) + backfill | ⏳ | — | Phase 2 |
| 11 | `/app/home` (stage, foundation checklist, next 3 moves, recent work) | ✅ | Logic tests; browser screenshots | Not yet run signed in, against real data |
| 12 | `/app/workspace` (Library, Artist record, Projects, Contacts, Catalog) | ✅ | Browser screenshot (Library tab) | Other tabs reuse existing components |
| 13 | `/app/marketplace` (shelves + all skills) | ✅ | Browser screenshot | Run page live preview still to do |
| 14 | 5-item navigation + redirects (`/app/overview`, `/app/agent-services`, `/app/profile`) | ✅ | curl on production build: 307s correct | Old pages still reachable |
| 15 | Final agent team review on Phase 2 | ⏳ | — | **Gate 2** |

## October 3, 2026: Custom GPT connection
- Personal connection key (Settings → Connect to ChatGPT). Stateless signed key; revoking changes a counter on the user, so every older key stops working. No database change.
- Three calls only: read artist profile, list saved-work titles, save a document. Saves go to the main desk's Library tagged `custom_gpt`. Cannot delete, cannot see email or billing.
- OpenAPI schema served at `/api/gpt/openapi` and shipped in the download pack (`chatgpt/custom-gpt/openapi.json`) with setup steps.
- Tested: 7 unit tests; live routes against a fake database (valid key 200, revoked key 401, bad input 422, 30/min limit 429, saved row owned by the key's user). Not tested: a real ChatGPT calling the real site.
