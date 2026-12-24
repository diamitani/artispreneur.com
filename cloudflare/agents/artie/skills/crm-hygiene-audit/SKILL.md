---
schema: artispreneur.skill/v1
id: crm-hygiene-audit
name: CRM Hygiene Audit
maturity: needs-tools
blocked_by: HubSpot CRM read tools (contacts, companies, deals search)
deliverable: "`draft`: findings report: duplicates, missing lifecycle stages, stale records, each with record IDs"
source: cloudflare/agents/artie/skills/crm-hygiene-audit/SKILL.md
specialist: hubspot-marketing-manager
---

# SKILL.md — CRM Hygiene Audit

## Purpose
Keep the portal trustworthy: a CRM full of duplicates and stale stages produces fake marketing numbers downstream.

## When to use
Weekly, before any campaign, or when a figure in a brief looks wrong.

## Inputs
- `scope`: contacts, companies, deals, or all (default all)

## Playbook
1. Find duplicate contacts (same email, same name+company) and duplicate companies (same domain).
2. List records missing lifecycle stage, owner, or source.
3. List deals or contacts untouched for 30+ days.
4. Report findings with record IDs and a recommended fix per finding. Report only: merging, updating or deleting waits for the owner's approval per finding.

## Output
Findings table (issue, record IDs, recommended fix) plus a one-line portal health summary.

## Guardrails
- Read-only. This skill never mutates a record.
- Never auto-merge. Merging destroys data when wrong, so the owner decides.
