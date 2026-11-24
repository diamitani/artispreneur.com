# HubSpot connection — setup and state

Owner-facing marketing ops for Artispreneur. Agent package: `cloudflare/agents/hubspot-marketing-manager/`.
Requested by Patrick 2026-11-23 (iMessage): track daily visits, social media and content outreach in HubSpot; manage the configuration through Enably.

## Current state

| Piece | State |
|---|---|
| Tracking snippet in `app/layout.tsx` | Shipped in code; renders only when `NEXT_PUBLIC_HUBSPOT_PORTAL_ID` is set |
| `HUBSPOT_ACCESS_TOKEN` | Waiting on Patrick to save a private-app token (vault request sent 2026-11-23) |
| `NEXT_PUBLIC_HUBSPOT_PORTAL_ID` on Vercel | Not set yet; comes from the token's portal once connected |
| CRM operations via Enably (`lib/connectors/providers.ts` in diamitani/enablygtm) | Ready; runs once the token lands |
| Agent runtime tools for HubSpot | Not built; the four data skills return 501 until then (intentional, per the no-mock-data bar) |

## Connect (six steps)

1. In HubSpot: Settings > Integrations > Private Apps > Create. Scopes: crm.objects.contacts read+write, crm.objects.companies read+write, crm.objects.deals read+write.
2. Save the token in the Instinct vault (link already sent to Patrick). The token response identifies the portal ID.
3. Set `NEXT_PUBLIC_HUBSPOT_PORTAL_ID` on the `gptpat` Vercel project (production + preview) and `HUBSPOT_ACCESS_TOKEN` server-only.
4. Redeploy. Load https://www.artispreneur.com and confirm `js.hs-scripts.com/<portal_id>.js` is in the page source.
5. In HubSpot: Reports > Analytics > Traffic Analytics. Confirm the first pageview within 15 minutes. No pageview means the snippet is not firing; report it, do not mark connected.
6. Run the first Enably-backed CRM operation (find/upsert/log via its HubSpot connector) and record the result here.

## Rules

- Read and log only until Patrick approves a specific write. No sends, enrollments, imports or deletions without his explicit approval for that action.
- Every reported number names its source and pull time. No invented metrics; missing data is reported as missing.
- The token never appears in drafts, receipts, logs or client-side env vars.
