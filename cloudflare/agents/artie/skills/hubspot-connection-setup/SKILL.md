---
schema: artispreneur.skill/v1
id: hubspot-connection-setup
name: HubSpot Connection Setup
maturity: playbook
deliverable: "`structured_result`: connection checklist with each step marked done, blocked or pending, plus the verification evidence"
source: cloudflare/agents/artie/skills/hubspot-connection-setup/SKILL.md
specialist: hubspot-marketing-manager
---

# SKILL.md — HubSpot Connection Setup

## Purpose
Take Artispreneur from "HubSpot not connected" to "visits, signups and outreach tracked in HubSpot" with real verification at each step.

## When to use
First connection, reconnecting after a token rotation, or verifying the connection after a deploy.

## Inputs
- `hub_id`: HubSpot Hub ID / portal ID (in the HubSpot URL and in Settings > Account Setup > Account Defaults; non-secret, no token needed)
- `token_saved`: whether the CRM access token is in the vault (yes/no; never the token itself)
- `site_url`: default https://www.artispreneur.com

## Playbook
Traffic first (needs only the Hub ID), CRM second (needs the token).
1. Confirm `NEXT_PUBLIC_HUBSPOT_PORTAL_ID` is set to the Hub ID on the Vercel project so the tracking snippet loader in `app/layout.tsx` renders `https://js.hs-scripts.com/<hub_id>.js`.
2. Load the site and confirm the HubSpot script tag is present in the page source.
3. In HubSpot, confirm the domain is tracked and check its cookie-consent banner setting (Settings > Privacy & Consent), then open Reports > Analytics > Traffic Analytics and confirm the first pageview arrives. No pageview within 15 minutes means the snippet is not firing; say so.
4. CRM token: legacy private-app creation was removed from the HubSpot account UI in late 2026. The current route is a Developer Platform project (v2026.09+) with a Service Key (static auth) at least-privilege scopes. Token is stored in the vault only, as a server-only env var (never `NEXT_PUBLIC_`).
5. Verify the token's capability with a read-only CRM call first and record exactly what it can do. Never claim CRM configuration from a find/upsert/note alone.
6. Record the result: what is connected, what is pending, and the exact evidence (step, time, what was observed).

## Output
A checklist of the six steps, each marked done / blocked / pending with its evidence, ending with one next action.

## Guardrails
- Never print or log the token. Refer to it as "the saved token".
- A step that was not verified is "pending", not "done".
