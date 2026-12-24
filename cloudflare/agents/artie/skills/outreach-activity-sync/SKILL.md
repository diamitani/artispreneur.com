---
schema: artispreneur.skill/v1
id: outreach-activity-sync
name: Outreach Activity Sync
maturity: needs-tools
blocked_by: a HubSpot CRM engagements write tool and owner approval for each batch
deliverable: "`draft`: the exact create/update call list for HubSpot, deduped, waiting for owner approval"
source: cloudflare/agents/artie/skills/outreach-activity-sync/SKILL.md
specialist: hubspot-marketing-manager
---

# SKILL.md — Outreach Activity Sync

## Purpose
Every approved outreach batch (LinkedIn DM batch, investor email round, content outreach) ends up as truthful HubSpot activity, so the CRM is the record of what actually went out.

## When to use
After the owner approves an outreach batch, or when he asks what a campaign has done so far.

## Inputs
- `batch`: list of recipients (name, company, profile URL or email), the approved message text, send date
- `campaign`: campaign name for association

## Playbook
1. Dedupe: search HubSpot for each recipient by email, then by company domain, before creating anything.
2. Prepare the call list: create contact (only when no match), then log the outreach as an engagement/note with date, channel and campaign.
3. Present the exact call list to the owner as a draft. Nothing writes until he approves that batch.
4. After approval and execution, report what was written with record IDs and what was skipped (already existed, missing identifier).

## Output
Draft call list (pre-approval) or write receipt with HubSpot record IDs (post-approval).

## Guardrails
- No contact is created without a real identifier supplied in the batch.
- No bulk writes. Each batch is approved separately.
- Opt-outs and bounces are honored immediately and recorded.
