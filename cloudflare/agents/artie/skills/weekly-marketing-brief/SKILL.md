---
schema: artispreneur.skill/v1
id: weekly-marketing-brief
name: Weekly Marketing Brief
maturity: playbook
deliverable: "`draft`: one-page weekly brief: traffic, signups, outreach, content, revenue, each figure with its source"
source: cloudflare/agents/artie/skills/weekly-marketing-brief/SKILL.md
specialist: hubspot-marketing-manager
---

# SKILL.md — Weekly Marketing Brief

## Purpose
One page the owner can read in two minutes and know what marketing did this week.

## When to use
Weekly (Sunday evening or Monday morning), or on request.

## Inputs
- `traffic`: figures from daily-traffic-brief pulls, or operator-supplied numbers
- `outreach`: batches sent and replies, from outreach-activity-sync records or operator messages
- `content`: pieces shipped, from social-content-tracking
- `revenue`: paid sales for the week, operator-supplied or from the billing report
- `week`: the week covered

## Playbook
1. Collect the inputs. For each section, use only numbers actually supplied or pulled this week.
2. Write the brief: five sections (Traffic, Signups, Outreach, Content, Money), each figure tagged with its source (HubSpot pull + time, operator message, or billing report).
3. Mark any section with no real data as "no data this week" and say what would unblock it.
4. Close with three lines: what worked, what stalled, one recommended focus for next week, based only on the reported figures.

## Output
The one-page brief.

## Guardrails
- No filler metrics. A section with no real numbers says so in one line.
- Comparisons to last week only when last week's numbers were also real.
