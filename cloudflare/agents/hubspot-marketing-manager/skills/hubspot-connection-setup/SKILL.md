---
schema: artispreneur.skill/v1
id: hubspot-connection-setup
name: HubSpot Connection Setup
maturity: playbook
deliverable: "`structured_result`: connection checklist with each step marked done, blocked or pending, plus the verification evidence"
source: cloudflare/agents/hubspot-marketing-manager/skills/hubspot-connection-setup/SKILL.md
---

# SKILL.md — HubSpot Connection Setup

## Purpose
Take Artispreneur from "HubSpot not connected" to "visits, signups and outreach tracked in HubSpot" with real verification at each step.

## When to use
First connection, reconnecting after a token rotation, or verifying the connection after a deploy.

## Inputs
- `portal_id`: HubSpot portal ID (from HubSpot Settings > Account Setup > Account Defaults)
- `token_saved`: whether the private-app token is in the vault (yes/no; never the token itself)
- `site_url`: default https://www.artispreneur.com

## Playbook
1. Confirm the private app exists in HubSpot (Settings > Integrations > Private Apps) with scopes: crm.objects.contacts read+write, crm.objects.companies read+write, crm.objects.deals read+write. Token is stored in the vault only.
2. Confirm `NEXT_PUBLIC_HUBSPOT_PORTAL_ID` is set on the Vercel project so the tracking snippet loader in `app/layout.tsx` renders `https://js.hs-scripts.com/<portal_id>.js`.
3. Confirm `HUBSPOT_ACCESS_TOKEN` is set as a server-only env var (never `NEXT_PUBLIC_`).
4. Load the site and confirm the HubSpot script tag is present in the page source.
5. Open HubSpot > Reports > Analytics > Traffic Analytics and confirm the first pageview arrives. No pageview within 15 minutes means the snippet is not firing; say so.
6. Record the result: what is connected, what is pending, and the exact evidence (step, time, what was observed).

## Output
A checklist of the six steps, each marked done / blocked / pending with its evidence, ending with one next action.

## Guardrails
- Never print or log the token. Refer to it as "the saved token".
- A step that was not verified is "pending", not "done".
