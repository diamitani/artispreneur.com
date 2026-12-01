# References — HubSpot Marketing Manager

## Provenance

- Owner request: Patrick Diamitani, iMessage 2026-11-23 18:09 CST (phonemsg-01M85E5GQGPQ5MCN07DGTF6W2D):
  connect HubSpot to Artispreneur to track daily visits, social media and content outreach;
  build the marketing manager agent with full structure (skills, sub-agents, manifests).
- Follow-up 2026-11-23 18:11 CST (phonemsg-01M85E8R4RW0SC2PG00XRBHJNM): manage and update the
  HubSpot configuration through Enably, as a live proof that Enably works.
- HubSpot was previously used for the investor campaign from pat@artispreneur.com (2026-10-07);
  browser sign-in was never completed (SMS code step), which is why this agent is built around a
  private-app token instead.

## External documentation

- HubSpot private apps: https://developers.hubspot.com/docs/guides/apps/private-apps/overview
- HubSpot tracking code: https://knowledge.hubspot.com/reports/install-the-hubspot-tracking-code
- HubSpot analytics API: https://developers.hubspot.com/docs/api-reference/analytics-v3/guide
- HubSpot CRM engagements: https://developers.hubspot.com/docs/api-reference/crm-engagements-v3/guide

## Related code

- Enably HubSpot connector (used for CRM operations, per the owner's steer): `lib/connectors/providers.ts` in diamitani/enablygtm (`hubspotFind`, `hubspotUpsert`, `hubspotLogNote`).
- Artispreneur tracking snippet: `app/layout.tsx` renders `js.hs-scripts.com/<NEXT_PUBLIC_HUBSPOT_PORTAL_ID>.js` when the env var is set.
