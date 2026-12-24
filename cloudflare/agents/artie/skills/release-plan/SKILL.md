---
schema: artispreneur.skill/v1
id: release-plan
name: Release Plan
maturity: playbook
deliverable: "`structured_result`: Campaign object with dated release timeline"
source: agents/skills/release-plan/SKILL.md
specialist: distribution-manager
---

# SKILL.md — Release Plan Build

## Purpose
Produce a dated release timeline from mastering through post-release, anchoring PR/content/outreach schedules to it.

## When to use
Artist sets or changes a release date.

## Inputs
- `release_date`: date
- `release_type`: single|EP|album
- `current_status`: string

## Steps
1. Work backward from release_date: mastering deadline, artwork deadline, distributor upload deadline (typically 2-4 weeks pre-release), pre-save setup, release day, post-release follow-up window.
2. Flag any deadline already at risk given current_status.
3. Save as Campaign (type=release) with dated timeline.
4. Notify pr-manager and content-producer of key dates for their own campaigns.

## Output fields
- `structured_result`: Campaign object with dated release timeline
- `next_action`: the nearest upcoming deadline

## References
- references/rights-and-business/music-streaming-guide.md

## Example

**Input:**
```
release_date=2026-09-20; release_type=single; current_status='mixed, not mastered'
```

**Output:**
```
{timeline:[{week:-4,label:'mastering deadline'},...], next_action: 'Book mastering this week — deadline in 4 weeks'}
```


## Guardrails
- Strictly adhere to verified artist data.
- Never perform irreversible side effects without user confirmation.
- Always include relevant professional disclaimers where applicable.
