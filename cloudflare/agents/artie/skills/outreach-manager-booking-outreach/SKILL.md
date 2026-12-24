---
schema: artispreneur.skill/v1
id: outreach-manager-booking-outreach
name: Booking Outreach
maturity: playbook
deliverable: "`structured_result`: array of OutreachContact (channel=venue)"
source: agents/skills/booking-outreach/SKILL.md
specialist: outreach-manager
---

# SKILL.md — Booking Outreach

## Purpose
Draft venue/promoter outreach and track offers through confirmed shows.

## When to use
Artist wants to book shows in a specific market/date range.

## Inputs
- `target_market`: city/region
- `date_range`: string
- `target_list`: from directory-search

## Steps
1. Draft a booking inquiry referencing EPK link and availability.
2. Match venues to market/date via directory-search.
3. Log OutreachContact (channel=venue) per target.
4. Track through to status=booked; sync date into Google Calendar.

## Output fields
- `structured_result`: array of OutreachContact (channel=venue)
- `next_action`: next batch of venue outreach or follow-up

## References
- None required

## Example

**Input:**
```
target_market='Chicago'; date_range='October'
```

**Output:**
```
{contacts: [{target_name:'The Hideout', status:'sent'}], next_action: 'Follow up with 3 venues next week'}
```


## Guardrails
- Strictly adhere to verified artist data.
- Never perform irreversible side effects without user confirmation.
- Always include relevant professional disclaimers where applicable.
