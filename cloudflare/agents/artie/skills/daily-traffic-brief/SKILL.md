---
schema: artispreneur.skill/v1
id: daily-traffic-brief
name: Daily Traffic Brief
maturity: needs-tools
blocked_by: a HubSpot analytics API read tool and the HUBSPOT_ACCESS_TOKEN env var
deliverable: "`draft`: one short brief: yesterday's visits, top pages, sources, new contacts, versus the 7-day average"
source: cloudflare/agents/artie/skills/daily-traffic-brief/SKILL.md
specialist: hubspot-marketing-manager
---

# SKILL.md — Daily Traffic Brief

## Purpose
Give the owner a truthful one-look answer to "what did the site do yesterday".

## When to use
Every morning, or whenever the owner asks for current traffic.

## Inputs
- `date`: the day to report (default yesterday, America/Chicago)

## Playbook
1. Pull HubSpot Traffic Analytics for the date: sessions, pageviews, top pages, traffic sources.
2. Pull new contacts created in the same window (CRM contacts API, filter by createdate).
3. Compare each figure to the trailing 7-day average from the same source.
4. Write the brief: numbers with their source and pull time. If the API returns nothing or the token is missing, the brief says "HubSpot not connected" and stops there. No estimates.

## Output
A short brief with a figures table (metric, value, 7-day average, source, pull time) and one next action.

## Guardrails
- Figures come only from the API pulls of this run. Never reuse yesterday's numbers as today's.
- If a metric is unavailable in the portal's tier, report it as unavailable, do not substitute a guess.
