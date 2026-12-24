# HubSpot connection — setup and state

Owner-facing marketing ops for Artispreneur. Agent package: the `hubspot-marketing-manager` specialist in `cloudflare/agents/artie/`.
Requested by Patrick 2026-11-23 (iMessage): track daily visits, social media and content outreach in HubSpot; manage the configuration through Enably.

## Current state

| Piece | State |
|---|---|
| Tracking snippet in `app/layout.tsx` | Shipped in code; renders only when `NEXT_PUBLIC_HUBSPOT_PORTAL_ID` is set |
| `HUBSPOT_ACCESS_TOKEN` | Waiting on Patrick. NOTE: HubSpot removed legacy private-app creation from the account UI in late 2026 (changelog 2026-08-27). The current route is a Developer Platform project (v2026.09+) with a Service Key (static auth), least-privilege CRM scopes. The vault request sent 2026-11-23 accepts either token form. |
| Hub ID / portal ID | Not known. Needed for the tracking snippet; does NOT need the CRM token. It is in the HubSpot URL (app.hubspot.com/contacts/<hub-id>/...) and in Settings > Account Setup > Account Defaults. Non-secret; Patrick can just text it. |
| `NEXT_PUBLIC_HUBSPOT_PORTAL_ID` on Vercel | Not set yet; set once the Hub ID is known |
| CRM operations via Enably (`lib/connectors/providers.ts` in diamitani/enablygtm) | Ready; runs once the token lands |
| Agent runtime tools for HubSpot | Not built; the four data skills return 501 until then (intentional, per the no-mock-data bar) |

## Connect (six steps)

Order matters: traffic tracking first (needs only the Hub ID), CRM second (needs the Service Key).

1. Get the Hub ID from Patrick (non-secret; see the state table). Set `NEXT_PUBLIC_HUBSPOT_PORTAL_ID` on the `gptpat` Vercel project (production + preview) and redeploy.
2. Load https://www.artispreneur.com and confirm `js.hs-scripts.com/<hub-id>.js` is in the page source.
3. In HubSpot: confirm artispreneur.com is an allowed tracked domain and check the cookie-consent banner setting for it (Settings > Privacy & Consent). Then Reports > Analytics > Traffic Analytics: confirm the first pageview within 15 minutes. No pageview means the snippet is not firing; report it, do not mark connected.
4. CRM: Patrick (or an approved delegate) creates a HubSpot Developer Platform project (v2026.09+) and a Service Key with least-privilege CRM scopes (contacts/companies read first; write scopes only when a write is approved). Save it in the Instinct vault (link already sent; accepts either token form) as `HUBSPOT_ACCESS_TOKEN`, server-only.
5. Verify capability with a read-only call first (Enably `hubspotFind` on contacts, limit 1). Record exactly what the token can and cannot do. Do not claim CRM configuration from a find/upsert/note alone.
6. Run any approved Enably-backed CRM operation and record the result here.

## Rules

- Read and log only until Patrick approves a specific write. No sends, enrollments, imports or deletions without his explicit approval for that action.
- Every reported number names its source and pull time. No invented metrics; missing data is reported as missing.
- The token never appears in drafts, receipts, logs or client-side env vars.
