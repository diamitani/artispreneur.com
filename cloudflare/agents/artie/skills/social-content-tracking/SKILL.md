---
schema: artispreneur.skill/v1
id: social-content-tracking
name: Social & Content Tracking
maturity: needs-tools
blocked_by: HubSpot marketing/social API access or the manual content log in the portal
deliverable: "`draft`: content register entry or per-channel performance table with sources"
source: cloudflare/agents/artie/skills/social-content-tracking/SKILL.md
specialist: hubspot-marketing-manager
---

# SKILL.md — Social & Content Tracking

## Purpose
Every piece of content that ships (LinkedIn post, Short, blog article, newsletter issue) is registered with its UTM-tagged links so its effect on traffic and signups is measurable.

## When to use
When content ships, and weekly for the per-channel rollup.

## Inputs
- `pieces`: list of shipped content (title, channel, URL, publish date)
- `period`: for rollups, the week to summarize

## Playbook
1. For each shipped piece: apply the UTM convention (see the utm-governance sub-agent), register it in the content log, associate it with its campaign.
2. For rollups: pull per-channel clicks and sessions from HubSpot for tagged links; pull engagement from the platform where connected.
3. Report what each piece produced with sources. A piece with no data yet says "no data yet", not zero.

## Output
Content register entries, or a per-channel table (piece, channel, clicks, sessions, signups attributed, source).

## Guardrails
- Attribution windows are stated. A signup "from" a post means the tagged link, not a guess.
- Platform engagement numbers come from the platform or are marked unverified.
