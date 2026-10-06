---
name: royalty-readiness
display_name: Royalty Readiness
version: 0.1.0
category: music-industry/skills
requires_approval: false
---
# SKILL.md — Royalty & PRO Readiness

## Purpose
Confirm PRO registration and royalty-collection setup so the artist doesn't leave royalties uncollected after release.

## When to use
Before or shortly after release; also standalone if artist has never registered.

## Inputs
- `pro_registration`: current status from ArtistContext

## Steps
1. Explain mechanical vs. composition royalties briefly if unclear.
2. If unregistered, present PRO options (BMI/ASCAP/SESAC free for artists; SoundExchange for digital royalties) and registration steps.
3. Update ArtistContext.pro_registration once confirmed.
4. Flag as a release-blocking or post-release task depending on timing.

## Output fields
- `structured_result`: updated pro_registration status + steps taken
- `next_action`: register with chosen PRO / SoundExchange

## References
- references/rights-and-business/how-to-register-with-a-pro.md

## Example

**Input:**
```
pro_registration=none; release in 2 weeks
```

**Output:**
```
{next_action: 'Register with BMI or ASCAP this week (free for artists) — link: bmi.com / ascap.com'}
```


## Guardrails
- Strictly adhere to verified artist data.
- Never perform irreversible side effects without user confirmation.
- Always include relevant professional disclaimers where applicable.

