# HubSpot Marketing Manager — human documentation

Owner-facing marketing operations agent. Not artist-facing.

## What it does today (v1, no tools)

- **hubspot-connection-setup** (playbook): the six-step runbook to connect the portal, with verification at each step.
- **weekly-marketing-brief** (playbook): compiles operator-supplied numbers into a sourced one-page brief.
- **campaign-draft** (playbook): drafts outreach/social copy from supplied facts only.

## What is blocked on tools (returns 501 skill_not_ready)

- **daily-traffic-brief**, **crm-hygiene-audit**, **social-content-tracking**: need HubSpot read tools.
- **outreach-activity-sync**: needs HubSpot write tools plus per-batch owner approval.

Blocked skills are refused by the runtime rather than faked, per the repo product bar.

## Connection state

Tracked in `docs/hubspot-connection.md` at the repo root. The tracking snippet ships in
`app/layout.tsx` and renders only when `NEXT_PUBLIC_HUBSPOT_PORTAL_ID` is set.
