# 30 - Erin's Grok marketplace skills: gap breakdown and what we built

> **Written:** October 21, 2026
> **Input:** Erin Mitten's "Label OS AI Tools" - 7 skills running as a Grok Bot template (build scripts private on her machine; the ADK/LangGraph repo she mentions is not public).
> **Measured against:** the 51 skills in `agents/manifests/skill-registry.yaml`, the live Royalty Health Check (`/royalty-check`, built Oct 19), and the artistepks.com EPK app.
> **Builds on:** `docs/29-label-os-review.md` (the strategy review of her roadmap docs). This doc covers her *shipped bot skills*, not the roadmap.

---

## 1. The short version

Her 7 skills = 1 EPK builder + 6 royalty/registration workflows. The EPK side is already covered (twice: `epk-build`/`create-an-epk` here, and the whole artistepks.com app). Of the 6 royalty skills, the *workflows* are real and worth having, but her claimed edge - custom MCP connectors that read ASCAP/BMI/MLC/SoundExchange directly - is unverifiable (private code) and is a route we already decided not to take (docs/29 section 6: those databases rate-limit and restrict automated queries; the artist files and checks everything themselves).

So this PR adds the 6 workflows as honest internal skills: same outcomes (gap lists, recovery plans, registration roadmaps, cited audit reports), done as guided checklists the artist executes on the official free databases. No skill claims a live registry lookup.

## 2. Her 7 skills, mapped

| # | Her skill | What it claims | What we already had | Verdict |
| --- | --- | --- | --- | --- |
| 1 | `build-epk` | Full EPK from an artist name/handle | `epk-build`, `create-an-epk`; artistepks.com's 13-stage pipeline with QA gate and readiness score | **Covered.** Ours is deeper (real pipeline, QA, scoring) |
| 2 | `royalty-gap-audit` | Checks ASCAP, BMI (Songview), MLC, SoundExchange for unregistered songs and missing shares | `/royalty-check` (free form + operator hand-check) + `claim-tracks-with-pro` (search plan guidance) | **Partial.** No song-by-song self-audit skill. **Added `royalty-gap-audit`** |
| 3 | `royalty-recovery-overview` | Turns an audit into dollar estimates + recovery plan | Nothing | **Added `royalty-recovery-plan`** (estimates from artist-supplied numbers, formulas shown, labeled ESTIMATE) |
| 4 | `artist-registration-plan` | Ranks where to register and what's needed | `royalty-readiness` (4 streams), `register-with-pro`, `legal-business-checklist` | **Partial.** No single ranked plan incl. AFM & SAG-AFTRA Fund, PPL/PRS. **Added `artist-registration-plan`** |
| 5 | `artist-news-check` | On-demand news scan; flags what's missing from the EPK | Nothing (EPK freshness was a plan item - docs/29 section 4.5) | **Added `artist-news-check`** (cited findings only; artist confirms every EPK change) |
| 6 | `royalty-coverage-audit` | Full case: identity, catalog rebuild, every collection route (MLC, SoundExchange, ASCAP/BMI, AFM & SAG-AFTRA Fund, PPL, PRS), mismatches, cited PDF, deadline-first | Nothing at this depth | **Added `royalty-coverage-audit`** (guided multi-session workflow; artist does lookups; cited report) |
| 7 | `royalty-registry-lookups` | Hands-on registry searches comparing writers, shares, ID codes; mismatches as leads | The lookup URLs live in `/admin/royalty-checks` (operator-facing, not a skill) | **Added `registry-lookup-worksheet`** (search plan + comparison table + mismatch rules; explicitly not automated) |

## 3. What we deliberately did NOT copy

- **Live registry connectors.** Her claimed edge. Unverifiable, against registry terms, and against our docs/29 decision. Every new skill says plainly: the artist performs lookups on official sites; results are recorded with source + date checked; NOT-CHECKED is an honest status.
- **Filing claims for the artist.** Already excluded in docs/29 section 6 (collection-agent legal risk). All new skills route filings to the artist.
- **Her bot format.** Grok Bot templates are chat config + private scripts. Ours are typed skill contracts in the real runtime, subscription-gated like the other internal skills.

## 4. artistepks.com mapping (the EPK app)

| Her skill | artistepks.com today | Gap there |
| --- | --- | --- |
| `build-epk` | The whole app: 13-stage pipeline, QA gate, engagement + readiness scores, PDF/HTML/deck | None - ahead of hers |
| `artist-news-check` | No news scan; EPK data is artist-supplied at build time | A "freshness check" on existing kits would fit its readiness/QA layer. Not built in this PR - it belongs in that repo's pipeline (`lib/epk/agent/`), ideally as a cited-sources freshness stage. Candidate follow-up. |
| The 5 royalty skills | Nothing - it's an EPK builder | **Correctly out of scope.** Royalty workflows belong to Artispreneur's rights side (skills + /royalty-check), not the EPK app. |

## 5. What this PR changes

6 new internal skills (kind `internal`, subscription-gated like `royalty-readiness`), each with typed completion criteria:

- `royalty-gap-audit` - song-by-song self-audit across Songview/ASCAP/BMI, The MLC, SoundExchange; FOUND/MISSING/WRONG/NOT-CHECKED grid; fix route per gap
- `royalty-recovery-plan` - labeled-estimate dollar ranges (artist's numbers x cited public rates) and a ranked recovery plan; referral option to admin publishers, never an upsell
- `artist-registration-plan` - ranked registration roadmap across the core four + AFM & SAG-AFTRA Fund + PPL/PRS when applicable
- `artist-news-check` - cited news scan + EPK freshness report (CURRENT / UPDATE SUGGESTED / CONFIRM WITH ARTIST)
- `royalty-coverage-audit` - the full-case audit: identity, catalog rebuild, all collection routes, cross-registry mismatch pass, cited deadline-first report
- `registry-lookup-worksheet` - official search URLs, exact-query logging, cross-source comparison table, mismatch-lead rules

Files: 6 new `agents/skills/<id>/SKILL.md`, entries in `agents/manifests/skill-registry.yaml` and `lib/rostr/skill-registry.json` (now 57 skills), completion criteria in `lib/rostr/skills.ts` and `lib/rostr/14-skills.ts` (kept identical), plus this doc.

## 6. What is NOT covered (honest list)

- **No live registry data.** These are guidance workflows. The artist still does every lookup by hand. If Erin's connectors are real, that remains her edge until the registries offer sanctioned API access.
- **Skills are `queued_only` in the runtime.** They reserve through PAL like the other internal skills; the worker executes them as agent playbooks. This PR adds the packages and contracts, not new worker behavior.
- **artistepks.com freshness stage** - mapped above, not built (separate repo, separate PR).
- **Marketplace distribution** - making these slash commands in a Grok Bot template is a packaging task (xAI docs path from earlier today), independent of this PR.
