# Scoring quick reference

| Score | Where | Formula | Detail |
|---|---|---|---|
| Engagement Score (engagement_v1) | Stage 4, `stage4_social.py` | S = 0.5E + 0.2C + 0.2K + 0.1G per platform; audience-weighted mean, half-up | `section-flow.md` § Stage 4 |
| Sound Summary™ bands | Stage 3, `stage3_catalog.py` | Mood / Tempo / Texture / Length / Lane bands | `section-flow.md` § Stage 3 |
| Readiness per view | `score.py` | 5 × 10 foundation + 50 weighted multipliers (only when W = 1), cap 89 without the audience requirement | `one-must-act-plan.md` |
| Jev verdict | `jev_qa.py` | 4-question battery → BLOCK / WARN / PASS | `jev-qa.md` |

All thresholds: `config/epk.v1.json`. Changing any value is a new config version, printed in the brief.
Open questions for v1 sign-off (from the spec): confirm the engagement caps (6% rate, 0.5% comments,
12 posts) and `min_public_count` 1,000; confirm USD-only fees for launch; confirm whether "Sound Summary™"
needs a trademark filing before public launch.
