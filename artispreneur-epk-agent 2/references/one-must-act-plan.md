# One Must Act plan + readiness (written before every render)

`scripts/plan.py` writes `{slug}_plan.yaml` from the state before anything is rendered.
`scripts/score.py` computes readiness per view. Define from the end, build from the start.

## Quantities for an EPK run

| | Meaning | Gate |
|---|---|---|
| **100** | every requested view ≥ 90 (Label-Grade) with its audience requirement; G1–G7 pass; Jev verdict PASS | `status: ready` + PASS |
| **T** (acceptable 99) | every view ≥ 75 (Professional), G1–G7 pass, PASS or caller-accepted WARN | — |
| **1** | 5 foundation items (below) | W = done ÷ 5 |
| **2–99** | multipliers, counted only when W = 1 | — |
| **0** | snapshot + intake + gates today | facts ledger |

**Foundation:** (1) identity + confirmed booking email · (2) landscape press photo · (3) latest release ·
(4) Spotify or Apple Music link · (5) real bio = artist statement + 3 stated facts + bio passes G3.

**Multipliers and weights (each view sums to 50):**

| Multiplier | Booking | Media | Brand | General |
|---|---|---|---|---|
| stats strip (≥ 2) | 5 | 5 | 7 | 7 |
| press quote | 4 | 14 | 6 | 8 |
| live proof (Q-PERF shows or highlights) | 12 | 4 | 3 | 6 |
| technical rider complete | 10 | 1 | 1 | 3 |
| discography depth (≥ 3 releases) | 4 | 7 | 5 | 7 |
| Engagement Score computed | 6 | 4 | 14 | 5 |
| credits on others' releases | 2 | 6 | 6 | 5 |
| portrait photo | 3 | 4 | 4 | 4 |
| Sound Summary™ shown | 4 | 5 | 4 | 5 |

**Audience requirements:** Booking = live proof + rider · Media = a press quote · Brand = an Engagement
Score · General = a press quote or live proof. Without it a view is capped at 89.
**Tiers:** ≥ 90 Label-Grade · ≥ 75 Professional · ≥ 55 Adequate · ≥ 30 Needs Work · else Not Ready.

## Decision

- `build`: no blocking gate and W = 1 → render and judge.
- `draft`: a gate failed or W < 1, but `allow_draft: true` → render a watermarked preview, never `ready`.
- `stop`: a gate failed and no draft allowed → nothing rendered; return `needs_input` / `needs_review` with the exact missing fields.

**Rejected multipliers** (below 1, hidden, listed): Engagement "Insufficient data" or Emerging · Sound
block hidden · files below spec · release-date conflicts · split profiles · rejected links · quote-less press.

**Actions (NPAO):** foundation gaps and blocking open items = Necessity · (unconfirmed items = Anxiety) ·
missing audience requirements = Priority · missing multipliers by total weight = Opportunity. The top 3 go
in the response.

## Example (`examples/pat-dia/output/pat-dia_b4254871_plan.yaml`)

W = 0.6: email not confirmed, and the bio is missing the artist statement and 2 stated facts → every view
scores 30 (Needs Work), multipliers not counted. Decision `draft` (allow_draft). Next: confirm the email,
send the statement and facts, answer Q-WRITE and rates (or skip them).
