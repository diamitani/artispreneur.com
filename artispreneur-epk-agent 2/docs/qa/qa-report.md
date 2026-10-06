![Artispreneur](../../assets/brand/artispreneur_logo_96.png)

# QA report · Artispreneur EPK Agent v1.0 · Oct 2, 2026
**Art Means Business.** · Jev QA (deterministic priors; no external judge configured) · stated exactly as verified

## Verdicts

| Scope | Verdict | Status / gates | Notes |
|---|---|---|---|
| Nova Reyes fixture (fictional, full path) | **PASS** | ready · G1:pass G2:pass G3:pass G4:pass G5:pass G6:pass G7:pass | PDF pages {'booking': 4, 'media': 4, 'brand': 4, 'general': 3} |
| Pat Dia reference case | **WARN** | needs_input · G1:fail G2:pass G3:fail G4:pass G5:pass G6:fail G7:pass | preview only; PDF pages {'booking': 3, 'media': 4, 'brand': 3, 'general': 3} |
| Automation backend (n8n + service + engine code) | **WARN** | — | confirmed findings with 0.40 <= p(risk) < 0.75 |

## What was verified

- `scripts/test_agent.py`: 14/14 (determinism, spec Pat Dia Sound Summary™ check, gates, formulas, Writer audit, privacy, themes, CSV safety, Jev verdicts).
- `automation/n8n/epk-service/test_pipeline.py`: ALL PASS · `generator/test_code_nodes.js`: 29 pass · `generator/lint_graph.py`: clean.
- `POST /v1/build` through FastAPI TestClient: 200, exit 0, 11 files for the fixture; wrong key → 401.
- G7 on both fixtures: 7 files, theme tokens only, contrast AA pairs, 390 px on all 4 views, ≤ 4 PDF pages per view. Every PDF page of both fixtures was looked at; the 390 px screenshots of the Booking view were looked at, and the other views were checked by the scroll-width test (`output/inspect/`).

## Not verified (still your move)

- Link resolution (HTTP 200): no network check was run (`--check-links`).
- Live n8n import, live Supabase, Docker image build, Vercel deploy (Build Guide D3).
- Real Pat Dia inputs: email confirmation, artist statement, 2 more stated facts, Q-WRITE / rates.

## Backend findings (adjudicated)

| Check | Where | p(risk) | Severity | Owner | False positive? |
|---|---|---|---|---|---|
| hardcoded_model | `automation/n8n/generator/lib.py:78` | 0.45 | 3 | render | no |
| http_url | `automation/n8n/generator/test_code_nodes.js:22` | 0.5 | 4 | render | likely |
| hardcoded_model | `automation/n8n/workflows/00-epk-core-pipeline.json:557` | 0.45 | 3 | render | no |
| hardcoded_model | `automation/n8n/workflows/00-epk-core-pipeline.json:726` | 0.45 | 3 | render | no |
| hardcoded_model | `automation/n8n/workflows/01-epk-intake.json:316` | 0.45 | 3 | render | no |
| hardcoded_model | `automation/n8n/workflows/02-epk-editor.json:585` | 0.45 | 3 | render | no |
| http_url | `scripts/test_agent.py:123` | 0.5 | 4 | render | likely |

Fix: Build Guide **D2.4** (move model ids into the n8n Config node / `EPK_WRITER_MODEL`). No secrets were found, webhooks use header auth, and `epk_submissions` has RLS enabled with no public policies.

## Pat Dia: blocking items (from the run)

- Q-WRITE: complete it or mark it skipped (missing Q-WRITE.pro).
- rates: complete it or mark it skipped (missing rates.lease|exclusive|day|split_note).
- Artist statement: 0 words (needs 40-400, in the artist's own words).
- Bio audit (G3) failed: bio.long: 179 words (needs 270-330); bio.standard: 107 words (needs 135-165)
- Confirm the booking email (gptpat123@gmail.com) by clicking the confirmation link. Required before publish.
- Three facts only you know: 1 of 3 given.

## Re-verification log

- Nova fixture, round 1: BLOCK (fee-privacy false positive: an opted-in $1,500 rate matched a private fee value) + media PDF 5 pages → fixed the check and the print layout → round 2: G7 fail (booking 5 pages) → auto-fit added → round 3: **PASS**, all gates pass.
