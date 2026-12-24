---
schema: artispreneur.skill/v1
id: content-calendar
name: Content Calendar
maturity: playbook
deliverable: "`structured_result`: Campaign object with dated timeline + draft copy"
source: agents/skills/content-calendar/SKILL.md
specialist: content-producer
---

# SKILL.md — Content Calendar Build

## Purpose
Generate a realistic, dated content calendar and draft captions/scripts tied to brand voice and any active release/campaign timeline.

## When to use
Ongoing content planning, or aligned to a release-plan Campaign.

## Inputs
- `brand_voice`: from ArtistContext/brand-positioning
- `timeframe`: e.g. '2 weeks'
- `linked_campaign_id`: optional Campaign ref
- `posting_cadence`: e.g. 3x/week

## Steps
1. Pull any linked Campaign timeline (e.g. release-plan) for key dates.
2. Define 2-4 content pillars matching brand voice and goals.
3. Build a dated calendar at the requested cadence.
4. Draft caption/script copy for each slot referencing the pillar.
5. Save as a Campaign record (type=content) or attach to existing Campaign.

## Output fields
- `structured_result`: Campaign object with dated timeline + draft copy
- `next_action`: first post to prep/shoot this week

## References
- schemas/campaign.schema.json

## Example

**Input:**
```
cadence=3x/week; linked_campaign_id=release-042 (drop in 3 weeks)
```

**Output:**
```
{timeline: [{week:1,label:'teaser',action:'post studio clip'}, ...], next_action: 'Shoot teaser clip this week'}
```


## Guardrails
- Strictly adhere to verified artist data.
- Never perform irreversible side effects without user confirmation.
- Always include relevant professional disclaimers where applicable.
