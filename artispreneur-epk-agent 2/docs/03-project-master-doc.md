![Artispreneur](../assets/brand/artispreneur_logo_96.png)

# Project Master Doc · Artispreneur EPK Agent
**Art Means Business.** · POP artifact I · Generated Oct 2, 2026 · Status: **Active (v1.0 engine built; deployment pending)** · Owner: Patrick Diamitani

## 1. Overview
The Artispreneur EPK Agent is the backend that turns an artist's intake and a platform snapshot into a
branded electronic press kit in four audience views (Booking, Media, Brand Partnership, General). It
produces one HTML, four PDFs, a brief and a discography CSV. Code decides every fact, number, order and
layout. A model only writes words inside fixed slots, and an audit rejects any sentence it can't trace.
**Business use case:** it powers artistepks.com and the Booking and Brand Managers in the Artispreneur
platform. Every artist gets a booker-ready kit in minutes instead of days, at about one model call per
kit, with proof behind every claim. That is the product's promise: *Art Means Business.*

## 2. Project goals (KPIs and reporting)
North star: **ready kits that produce a reply** (see `02-kpi-tracking.md`). Core KPIs: ready kits per
month (target 50 at 90 days), intake → ready ≥ 60%, Jev PASS ≥ 90%, cost per kit < $0.10, inquiries
per published kit ≥ 1 in 30 days. Execution metrics: runs, users, `/v1/build` requests, briefs.
Milestones M0–M5 (M0 done Oct 2, 2026).

## 3. KPI reporting framework
| | |
|---|---|
| Reporting platforms | Supabase (`epk_submissions`) → private admin dashboard (HTML artifact now, Next.js admin later) → monthly Sheets export |
| Source → display | status/gates/verdict → funnel · engagement & model → quality/cost tiles · mailto clicks + survey → outcomes |
| KPI types | time saved (days → minutes), revenue generated (Pro $29.99/mo conversions), productivity (kits per Manager), quality (PASS rate) |
| Cadence | daily alerts (failed / BLOCK) · weekly funnel + gate reasons · monthly ELT summary + config version log |
| Dashboard architecture | SQL views without PII columns; read-only service role; one page, 6 tiles + funnel |
| Milestones & wins | M0 skill v1 ✅ · M1 spec sign-off · M2 service live · M3 Pat Dia ready · M4 form + kit pages · M5 launch |
| **P&L ownership** | **Patrick Diamitani** (Artispreneur, Inc.) is accountable for results and pivots; credit goes to the Booking/Brand Manager product line; the builder agent owns build defects; the QA agent owns detection only |

## 4. Features

| # | Feature | NPAO | 4Ds | Status |
|---|---|---|---|---|
| 1 | Stage 1 intake + G1 (fields, links, files, email confirm) | N | D2 | built (engine); form pending |
| 2 | Platform snapshot with `fetched_at` | N | D2 | n8n extractor exists; to switch to snapshot shape |
| 3 | Facts ledger + G2 | N | D2 | built |
| 4 | Discography rules + Sound Summary™ bands + G4 | P | D2 | built (spec check reproduced) |
| 5 | Engagement Score v1 + tiers + G5 | P | D2 | built |
| 6 | Add-ons by artist type + G6 (rider, fees, rates, Q-sets) | P | D2 | built |
| 7 | Bio slot plan + Writer + audit + cache (G3) | P | D2 | built |
| 8 | One Must Act plan + readiness per view | P | D2 | built |
| 9 | 4-view render, official theme, auto-fit PDFs + G7 | P | D2 | built |
| 10 | Jev QA verdict + re-verify loop | A | D4 | built |
| 11 | `/v1/build` service endpoint | O | D3 | built (TestClient); deploy pending |
| 12 | artistepks.com intake form + kit pages | O | D2 | planned (Build Guide phases 1, 4) |
| 13 | Publish with approval + public URL | O | D3 | planned |

## 5. End users

| User | Count (launch) | Technical level | Access |
|---|---|---|---|
| Independent artists | first 10 → 50/month | non-technical | artistepks.com form, kit link, PDFs |
| Bookers, editors, brand teams | per kit | non-technical | kit URL / PDF |
| Artispreneur team (Pat) | 1–3 | non-technical founder | admin dashboard, brief |
| Builder / QA agents | 2 | technical (AI) | repo, skill, scripts |

## 6. Tech stack
**Production (locked):** Next.js 15 App Router + TypeScript + Tailwind + shadcn/ui + Zod (artistepks.com) ·
Supabase Postgres + Storage (`epk_submissions`, bucket `epk`) · Python EPK service (FastAPI, Playwright,
librosa) with `POST /v1/build` running this engine · n8n (webhooks, extractor, error handler) · any LLM as
Writer (Claude API by default, via env) · Vercel.
**Dev/staging:** local Python 3.10+ (`scripts/test_agent.py`), FastAPI TestClient, n8n test instance, Supabase branch.

**Key sheet (pointers only, never values):**

| Secret | Where | Owner |
|---|---|---|
| `EPK_SERVICE_KEY`, `EPK Webhook Key` | service env + n8n credential | Pat |
| Supabase service role key | n8n credential `EPK Supabase` | Pat |
| Writer model key (`EPK_WRITER_API_KEY`) / AI Gateway key | Drive "api keys" sheet → service env | Pat |
| Spotify OAuth2 client, YouTube API key, Firecrawl key | n8n credentials | Pat |

**Data resources:** Apple iTunes Lookup API · Spotify Web API · YouTube Data API v3 · SoundCloud page read · Instagram/TikTok via connected accounts · Supabase project · spec PDF · `config/epk.v1.json`.

## 7. Build plan
| Phase | Duration | Status | % |
|---|---|---|---|
| PreD research + spec | done | complete | 100 |
| D1 design (tokens, section contract, views) | done | complete | 100 |
| D2 develop (engine ✅; web app phases 0–4 pending) | 3 weeks | in progress | 55 |
| D3 deploy (service, n8n, Vercel) | 1 week | not started | 0 |
| D4 debug / iterate (Jev loop, regression hashes) | ongoing | started | 20 |
Detail: `05-build-guide.md`.

## 8. Deployment plan
Service: Docker image from the package root (`automation/n8n/epk-service/Dockerfile.agent`) → Render/Fly →
`GET /health`. n8n: import 03, 00, 04, 01, 02 → wire ids → Config nodes → error workflow → activate. Web:
Vercel project for artistepks.com with env vars. **Rollback:** deactivate webhooks 01/02; previous builds
stay under `epk/{slug}/vN/`; restore an older `state` and send `resume`. **Access:** Pat holds production
access; agents get least-privilege keys.

## 9. Testing plan
| Type | Tool | Pass criteria | Owner |
|---|---|---|---|
| Engine unit + spec checks | `scripts/test_agent.py` | 14/14 | builder |
| Regression | Pat Dia + Nova fixtures, file hashes vs last approved build | identical hashes | QA agent |
| Service | `test_pipeline.py`, TestClient `/v1/build` | ALL PASS, 200, 7+ files | builder |
| n8n | Code-node tests, graph lint, live import test plan | 29/29, clean, ready callback | builder |
| Backend QA | `backend_checks.py` + Jev | PASS (currently WARN: 5 hard-coded model ids) | QA agent |
| Visual | `--inspect` images, 390 px, PDFs | looked at every page | QA agent + Pat |
**Definition of done:** G1–G7 pass · Jev PASS · tests green · docs updated · Pat approves publish.

## 10. Tools and scripts
Tools: Python 3.10+, Playwright 1.56 + Chromium, pypdf, Pillow, poppler `pdftoppm`, FastAPI, n8n, Supabase, mermaid-cli.

| Script | Trigger | Purpose |
|---|---|---|
| `scripts/build.py` | manual / `/v1/build` | full run |
| `scripts/flow.py` | build | stages + gates G1–G6 |
| `scripts/writer.py` | manual / n8n AI node | Writer prompt, save, call |
| `scripts/render.py` | build | 4 views + PDFs |
| `scripts/qa_check.py`, `jev_qa.py` | build | G7 + verdict |
| `scripts/plan.py`, `score.py` | build | One Must Act plan, readiness |
| `scripts/backend_checks.py` | CI / release | automation QA |
| `scripts/test_agent.py` | CI | self-test |

## 11. Documentation needed
| Doc | Audience | Owner | Status |
|---|---|---|---|
| SKILL.md + references | agents | Claude | done |
| README (install) | Pat, builders | Claude | done |
| POP docs 00–06 | Pat, builders, ELT | Claude | done |
| Diagrams | everyone | Claude | done |
| ELT deck | partners, investors | Claude | done |
| Artist help page ("what to send and why") | artists | Pat | to write from `references/questionnaire.md` |
| Runbook (on-call) | operator | builder | at D3 |

## 12. Next steps
**First Necessity:** Pat signs off the four open config questions (engagement caps, `min_public_count`,
USD-only, the Sound Summary™ trademark check), then confirms the Pat Dia email and sends his statement
+ 2 more stated facts. Then: deploy the service (D3.1) → import n8n (D3.2) → move workflow 00 onto
`/v1/build` (D2.3) → Build Guide phases 0–6 for artistepks.com.

## 13. Collaborators
Owner: Patrick Diamitani · Manager: Patrick Diamitani · Builders: coding agent (Cursor/Antigravity/Claude
Code) · QA: Jev backend QA agent · Team: Artispreneur Booking Manager + Brand Manager · ELT: Artispreneur, Inc. founder.

## 14. PRD
See `04-prd.md` (problem, solution, scope, success criteria, non-functional requirements, risks).
