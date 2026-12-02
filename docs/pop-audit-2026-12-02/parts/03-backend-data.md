# 03 - Backend, data, billing, integrations (audit 2026-12-02)

Read-only audit. Status: PARTIAL DRAFT (section 1 complete; sections 2-6 being refined). All auth/validation columns derive from a regex pass over each `route.ts` plus manual reading of the ambiguous ones; "UNVERIFIED" marks anything not read line by line.

Architecture note (lib/supabase/server.ts:1-12): API routes use the **service-role client for essentially all reads/writes** (RLS bypassed); access control is done in code via `getRequestUser()` (cookie session, falling back to `Authorization: Bearer <supabase access token>`, lib/supabase/server.ts:~85-120). RLS is therefore a second line of defense, not the first.

## 1. API inventory (200 route.ts under app/; 2 further route.ts in paperclip-master/ are vendored examples, out of scope)

Verified: `find . -name route.ts` = 202, minus 2 under `paperclip-master/` = 200, matching routes.txt. Auth column abbreviations: "session" = `getRequestUser()` or a wrapper (`deskContext`, `requireVaultUser`, `requireStagecraftUser`, `guard` in lib/royalties/http.ts, `requireConnectOwner`).

#### Admin (5)

| Route | Methods | Auth | Validation | Touches (tables / rpc / services) |
|---|---|---|---|---|
| `/api/admin/artist-claims` | GET,POST | admin (profiles.role or bootstrap emails) | none/manual | - |
| `/api/admin/artist-listings/import` | POST | admin (profiles.role or bootstrap emails) | none/manual | - |
| `/api/admin/metrics` | GET | admin (profiles.role or bootstrap emails) | none/manual | agent_feedback,desk_items,desks,profiles,token_budgets,waitlist_leads |
| `/api/admin/official` | GET | admin (profiles.role or bootstrap emails) | none/manual | - |
| `/api/admin/users` | GET | admin (profiles.role or bootstrap emails) | none/manual | profiles, Stripe |

#### Auth, MCP & public API (18)

| Route | Methods | Auth | Validation | Touches (tables / rpc / services) |
|---|---|---|---|---|
| `/.well-known/oauth-authorization-server` | GET | PUBLIC metadata | n/a | - |
| `/.well-known/oauth-protected-resource/[[...path]]` | GET | PUBLIC metadata | n/a | - |
| `/.well-known/openai-apps-challenge` | GET | PUBLIC | n/a | - |
| `/api/auth/google` | GET,POST | PUBLIC (initiates OAuth) | safeNext | - |
| `/api/auth/password` | POST | PUBLIC (sign-in/up) | zod | - |
| `/api/auth/signout` | POST | PUBLIC (cookie sign-out) | n/a | - |
| `/api/mcp` | GET,POST | session or Bearer (MCP) | manual | catalog_tracks |
| `/api/mcp-servers` | GET,POST | session + rate limit | manual | - |
| `/api/mcp-servers/[id]` | DELETE,POST | session + rate limit | manual | - |
| `/api/oauth/decision` | POST | session (Supabase auth) + Origin check | regex | - |
| `/api/oauth/grants` | DELETE,GET | session (Supabase auth) + Origin check (DELETE) | regex | - |
| `/api/router/v1/chat/completions` | POST | Bearer GPT key OR session | manual | AI |
| `/api/router/v1/models` | GET | PUBLIC | n/a | - |
| `/auth/callback` | - | PUBLIC (code exchange) | safeNext | - |
| `/auth/confirm` | - | PUBLIC (OTP confirm) | safeNext | - |
| `/mcp` | DELETE,GET,POST | OAuth bearer (Supabase OAuth) per tool | MCP schemas | - |
| `/mcp/account` | DELETE,GET,POST | OAuth bearer | MCP schemas | - |
| `/mcp/royalties` | GET,POST | OAuth bearer | MCP schemas | - |

#### Billing / credits / BYOK / settings (14)

| Route | Methods | Auth | Validation | Touches (tables / rpc / services) |
|---|---|---|---|---|
| `/api/billing/checkout` | POST | session (cookie/Bearer JWT via getRequestUser) + rate limit | zod | Stripe,PostHog |
| `/api/billing/portal` | POST | session (cookie/Bearer JWT via getRequestUser) + rate limit | none/manual | user_ai_subscriptions, Stripe |
| `/api/billing/webhook` | POST | Stripe webhook signature | n/a (event union) | profiles,purchases,stripe_events, rpc:ai_sync_subscription, Stripe,RevenueCat |
| `/api/billing/webhook/revenuecat` | POST | static bearer REVENUECAT_WEBHOOK_SECRET (timing-safe) | manual envelope checks | profiles,purchases, Stripe,RevenueCat |
| `/api/byok` | DELETE,GET,PUT | session (cookie/Bearer JWT via getRequestUser) + rate limit | none/manual | - |
| `/api/byok/test` | POST | session (cookie/Bearer JWT via getRequestUser) + rate limit | none/manual | user_api_keys |
| `/api/credits` | GET | session (cookie/Bearer JWT via getRequestUser) | none/manual | - |
| `/api/credits/checkout` | POST | session (cookie/Bearer JWT via getRequestUser) + rate limit | zod | Stripe,PostHog |
| `/api/downloads` | GET | session (cookie/Bearer JWT via getRequestUser) | none/manual | - |
| `/api/downloads/[sku]` | GET | session (cookie/Bearer JWT via getRequestUser) + rate limit | none/manual | - |
| `/api/downloads/checkout` | POST | session (cookie/Bearer JWT via getRequestUser) + rate limit | zod | Stripe,PostHog |
| `/api/settings/ai-key` | DELETE,GET,PUT | session (cookie/Bearer JWT via getRequestUser) + rate limit | none/manual | user_ai_keys |
| `/api/settings/smtp` | DELETE,GET,PUT | session (cookie/Bearer JWT via getRequestUser) + rate limit | none/manual | user_smtp_accounts |
| `/api/storage/checkout` | POST | session (cookie/Bearer JWT via getRequestUser) + rate limit | zod | profiles, Stripe,PostHog |

#### Catalog (15)

| Route | Methods | Auth | Validation | Touches (tables / rpc / services) |
|---|---|---|---|---|
| `/api/catalog` | GET,POST | session (cookie/Bearer JWT via getRequestUser) | zod | catalog_tracks |
| `/api/catalog/[id]` | DELETE,PATCH | session (cookie/Bearer JWT via getRequestUser) | zod | catalog_tracks, Storage |
| `/api/catalog/[id]/assets` | POST | session (cookie/Bearer JWT via getRequestUser) | none/manual | catalog_assets,catalog_tracks, Storage |
| `/api/catalog/audio/[id]` | GET | session (cookie/Bearer JWT via getRequestUser) | none/manual | catalog_tracks, Storage |
| `/api/catalog/export` | GET | session (cookie/Bearer JWT via getRequestUser) | none/manual | catalog_tracks |
| `/api/catalog/import-csv` | POST | session (cookie/Bearer JWT via getRequestUser) | zod | catalog_tracks |
| `/api/catalog/import-dsp` | POST | session (cookie/Bearer JWT via getRequestUser) + rate limit | zod | catalog_tracks |
| `/api/catalog/ingest` | POST | session (cookie/Bearer JWT via getRequestUser) + rate limit | zod | - |
| `/api/catalog/splits` | GET,POST | session (cookie/Bearer JWT via getRequestUser) | zod | catalog_splits,catalog_tracks |
| `/api/catalog/splits/[id]/document` | GET | session (cookie/Bearer JWT via getRequestUser) | zod | catalog_tracks |
| `/api/catalog/splits/send` | POST | session (cookie/Bearer JWT via getRequestUser) | none/manual | - |
| `/api/catalog/upload` | POST | session (cookie/Bearer JWT via getRequestUser) + rate limit | zod | Storage |
| `/api/catalog/upload/complete` | POST | session (cookie/Bearer JWT via getRequestUser) + rate limit | zod | catalog_tracks, Storage |
| `/api/catalog/upload/sign` | POST | session (cookie/Bearer JWT via getRequestUser) + rate limit | zod | Storage |
| `/api/catalog/webhook` | POST | session (cookie/Bearer JWT via getRequestUser) + rate limit | zod | catalog_tracks |

#### Chat / agents / rostr / desks (63)

| Route | Methods | Auth | Validation | Touches (tables / rpc / services) |
|---|---|---|---|---|
| `/(app)/app/desks/go` | GET | session (cookie/Bearer JWT via getRequestUser) | none/manual | - |
| `/api/agent-feedback` | POST | session (cookie/Bearer JWT via getRequestUser) | zod | agent_feedback |
| `/api/agent-grok` | POST | session (cookie/Bearer JWT via getRequestUser) + rate limit | zod | rpc:agent_claim_starter, AI |
| `/api/agent-jobs/[id]` | DELETE,GET | session (cookie/Bearer JWT via getRequestUser) | none/manual | - |
| `/api/agent-jobs/callback` | POST | Worker HMAC | manual | desk_conversations, AI |
| `/api/agent-jobs/tools` | POST | Worker HMAC + tool allow-list | manual | - |
| `/api/agent/actions/[id]` | GET,POST | session (cookie/Bearer JWT via getRequestUser) + rate limit | zod | - |
| `/api/agent/export` | GET | session (cookie/Bearer JWT via getRequestUser) | none/manual | desks |
| `/api/agent/import` | POST | session (cookie/Bearer JWT via getRequestUser) | none/manual | desk_items,desks |
| `/api/agent/preview` | POST | PUBLIC + IP rate limit (fail-open on limiter error) | zod | AI |
| `/api/artifacts/[id]` | GET | session (cookie/Bearer JWT via getRequestUser) | none/manual | desk_items |
| `/api/artist-memory` | DELETE,GET | session (cookie/Bearer JWT via getRequestUser) | none/manual | desk_items |
| `/api/chat` | POST | session (cookie/Bearer JWT via getRequestUser) + OAuth/MCP + rate limit | none/manual | Composio,AI,Langfuse,Cloudflare |
| `/api/chat/attachments` | POST | session (cookie/Bearer JWT via getRequestUser) + rate limit | zod | chat_attachments, Storage |
| `/api/chat/attachments/[id]` | DELETE,GET,POST | session (cookie/Bearer JWT via getRequestUser) | none/manual | chat_attachments,user_ai_keys, Storage |
| `/api/chat/history` | GET | session (cookie/Bearer JWT via getRequestUser) | none/manual | desk_conversations,desks |
| `/api/chat/models` | GET | session (cookie/Bearer JWT via getRequestUser) | none/manual | AI |
| `/api/chat/usage` | GET | session (cookie/Bearer JWT via getRequestUser) | none/manual | - |
| `/api/desks` | GET,POST | session (cookie/Bearer JWT via getRequestUser) | zod | desk_conversations,desk_items,desks |
| `/api/desks/[id]` | DELETE,GET,PATCH | session (cookie/Bearer JWT via getRequestUser) | zod | desk_conversations,desk_items,desks |
| `/api/desks/[id]/conversations/[conversationId]` | DELETE,GET,PATCH | session (cookie/Bearer JWT via getRequestUser) | none/manual | desk_conversations,desk_items,desk_messages |
| `/api/desks/[id]/items` | POST | session (cookie/Bearer JWT via getRequestUser) | zod | desk_items, PostHog |
| `/api/desks/[id]/items/[itemId]` | DELETE,PATCH | session (cookie/Bearer JWT via getRequestUser) | zod | desk_items |
| `/api/desks/[id]/items/[itemId]/export` | POST | session (cookie/Bearer JWT via getRequestUser) + rate limit | zod | Composio |
| `/api/desks/[id]/items/[itemId]/render` | GET,POST | session (cookie/Bearer JWT via getRequestUser) + rate limit | none/manual | - |
| `/api/desks/[id]/items/[itemId]/video` | GET | session (cookie/Bearer JWT via getRequestUser) | none/manual | - |
| `/api/desks/feedback` | POST | session (cookie/Bearer JWT via getRequestUser) | zod | desk_feedback |
| `/api/gpt/documents` | POST | GPT connection key (signed bearer + revocation epoch) | zod | desk_items,desks, PostHog |
| `/api/gpt/key` | DELETE,GET,POST | session + rate limit | n/a | - |
| `/api/gpt/library` | GET | GPT connection key (signed bearer + revocation epoch) | none/manual | - |
| `/api/gpt/openapi` | GET | PUBLIC | n/a | - |
| `/api/gpt/record` | GET | GPT connection key (signed bearer + revocation epoch) | none/manual | profiles |
| `/api/harness/durable` | GET,POST | session (cookie/Bearer JWT via getRequestUser) | none/manual | - |
| `/api/harness/runs` | POST | session (cookie/Bearer JWT via getRequestUser) + rate limit | none/manual | - |
| `/api/harness/runs/[runId]` | GET | session (cookie/Bearer JWT via getRequestUser) | none/manual | - |
| `/api/harness/runs/[runId]/execute` | POST | session (cookie/Bearer JWT via getRequestUser) + rate limit | none/manual | AI,Cloudflare |
| `/api/intake` | GET,POST | session (cookie/Bearer JWT via getRequestUser) | none/manual | profiles |
| `/api/intent` | POST | PUBLIC + IP token bucket | manual (message<=2000) | - |
| `/api/library` | GET | session (cookie/Bearer JWT via getRequestUser) | none/manual | - |
| `/api/onboarding/starter-pack` | GET,POST | session (cookie/Bearer JWT via getRequestUser) | none/manual | catalog_tracks,desk_items,desks,profiles |
| `/api/onboarding/website` | POST | session (cookie/Bearer JWT via getRequestUser) + rate limit | zod | desk_items,desks |
| `/api/paperclip/[...slug]` | DELETE,GET,PATCH,POST,PUT | session (cookie/Bearer JWT via getRequestUser) | none/manual | - |
| `/api/projects` | GET,POST | session (cookie/Bearer JWT via getRequestUser) | zod | agent_projects |
| `/api/projects/[id]` | DELETE,GET,PUT | session (cookie/Bearer JWT via getRequestUser) | zod | agent_projects |
| `/api/projects/workspace` | GET,PUT | session (cookie/Bearer JWT via getRequestUser) | none/manual | project_workspaces |
| `/api/prompts/export` | GET | PUBLIC | enum check | - |
| `/api/rostr/chat` | POST | session (delegates to api/chat POST) | none (delegated) | AI |
| `/api/rostr/cloudflare` | GET,POST | GET public; POST session | zod (POST) | Cloudflare |
| `/api/rostr/compress` | POST | PUBLIC (no auth, no rate limit) | none; demo nodes with hard-coded fake data | - |
| `/api/rostr/pop` | POST | optional session (anon allowed) | none (hand defaults) | - |
| `/api/rostr/qa` | GET,POST | PUBLIC (no auth, no rate limit) | n/a (runs in-process self-test) | - |
| `/api/rostr/skills` | GET,PATCH,POST | GET public/optional session; POST/PATCH session | zod | - |
| `/api/services/run` | POST | session (cookie/Bearer JWT via getRequestUser) | none/manual | - |
| `/api/skills/[slug]/package` | GET | PUBLIC (redirect) | catalog lookup | - |
| `/api/skills/export-all` | GET | session (cookie/Bearer JWT via getRequestUser) | none/manual | - |
| `/api/skills/list` | GET | session (cookie/Bearer JWT via getRequestUser) | none/manual | - |
| `/api/spine` | GET,POST | session (cookie/Bearer JWT via getRequestUser) | none/manual | catalog_tracks |
| `/api/spine/audit` | POST | session (cookie/Bearer JWT via getRequestUser) | none/manual | - |
| `/api/spine/roster` | GET | session (cookie/Bearer JWT via getRequestUser) | none/manual | - |
| `/api/spine/worth` | GET | session (cookie/Bearer JWT via getRequestUser) | none/manual | - |
| `/api/studio/session` | GET | session (cookie/Bearer JWT via getRequestUser) | none/manual | - |
| `/api/tools/installations` | DELETE,GET,POST | session (cookie/Bearer JWT via getRequestUser) | none/manual | - |
| `/api/workspaces` | DELETE,GET,PATCH,POST | session (cookie/Bearer JWT via getRequestUser) + rate limit | zod | - |

#### Connect / economy / stagecraft (18)

| Route | Methods | Auth | Validation | Touches (tables / rpc / services) |
|---|---|---|---|---|
| `/api/connect/accounts` | GET,POST | session (cookie/Bearer JWT via getRequestUser) | zod | connect_accounts, Stripe |
| `/api/connect/accounts/[accountId]/onboard` | POST | session (cookie/Bearer JWT via getRequestUser) | none/manual | Stripe |
| `/api/connect/accounts/[accountId]/portal` | POST | session (cookie/Bearer JWT via getRequestUser) | none/manual | Stripe |
| `/api/connect/accounts/[accountId]/status` | GET | session (cookie/Bearer JWT via getRequestUser) | none/manual | Stripe |
| `/api/connect/accounts/[accountId]/subscribe` | POST | session (cookie/Bearer JWT via getRequestUser) | none/manual | Stripe |
| `/api/connect/checkout` | POST | PUBLIC (storefront buyer) | zod | Stripe |
| `/api/connect/products` | GET,POST | session (cookie/Bearer JWT via getRequestUser) | zod | Stripe |
| `/api/connect/webhooks/subscriptions` | POST | Stripe webhook signature | n/a | connect_accounts,stripe_events, Stripe |
| `/api/connect/webhooks/thin` | POST | Stripe webhook signature | n/a | stripe_events, Stripe |
| `/api/economy/services` | GET,POST | session (cookie/Bearer JWT via getRequestUser) | zod | artist_services, Stripe |
| `/api/economy/services/[id]/book` | POST | session (cookie/Bearer JWT via getRequestUser) | zod | artist_services,service_orders, Stripe |
| `/api/stagecraft/bookings` | GET,POST | session (cookie/Bearer JWT via getRequestUser) | none/manual | - |
| `/api/stagecraft/bookings/[id]` | PATCH | session (cookie/Bearer JWT via getRequestUser) | none/manual | Stripe |
| `/api/stagecraft/bookings/[id]/deposit` | POST | session (cookie/Bearer JWT via getRequestUser) | none/manual | Stripe |
| `/api/stagecraft/payouts` | POST | session (cookie/Bearer JWT via getRequestUser) | none/manual | Stripe |
| `/api/stagecraft/venue` | GET,PUT | session (cookie/Bearer JWT via getRequestUser) | none/manual | Stripe |
| `/api/stagecraft/venue/calendar` | POST | session (cookie/Bearer JWT via getRequestUser) | none/manual | - |
| `/api/stagecraft/waitlist` | POST | session (cookie/Bearer JWT via getRequestUser) | none/manual | - |

#### Content / marketing / integrations (20)

| Route | Methods | Auth | Validation | Touches (tables / rpc / services) |
|---|---|---|---|---|
| `/(marketing)/blog/feed.xml` | GET | UNCLASSIFIED | none/manual | - |
| `/api/academy/curriculum/[slug]` | GET | PUBLIC | slug lookup | - |
| `/api/academy/dashboard` | GET | session (cookie/Bearer JWT via getRequestUser) | none/manual | academy_certificates,academy_gamification,academy_progress |
| `/api/academy/progress` | GET | session (cookie/Bearer JWT via getRequestUser) | none/manual | academy_progress |
| `/api/academy/quiz` | POST | session (cookie/Bearer JWT via getRequestUser) | none/manual | academy_certificates,academy_gamification,academy_progress |
| `/api/academy/verify/[code]` | GET | PUBLIC (cert code) | code lookup | academy_certificates |
| `/api/integrations` | GET | session (cookie/Bearer JWT via getRequestUser) + rate limit | none/manual | Composio |
| `/api/integrations/[accountId]` | DELETE | session (cookie/Bearer JWT via getRequestUser) + rate limit | none/manual | Composio |
| `/api/integrations/catalog` | GET | session (cookie/Bearer JWT via getRequestUser) + rate limit | none/manual | Composio |
| `/api/integrations/connect` | POST | session (cookie/Bearer JWT via getRequestUser) + rate limit | zod | Composio |
| `/api/newsletter/subscribe` | POST | PUBLIC + IP rate limit | zod | - |
| `/api/newsletter/unsubscribe` | GET | token in query (64-hex unsubscribe_token) | regex | - |
| `/api/official` | GET,POST | session (cookie/Bearer JWT via getRequestUser) + rate limit | none/manual | Resend |
| `/api/waitlist` | POST | optional session; anon allowed | hand-rolled asString/slice; no rate limit seen | waitlist_leads |
| `/go/[partner]` | GET | PUBLIC redirect | allow-list (UNVERIFIED) | - |
| `/ref/[code]` | GET | PUBLIC redirect + cookie | regex | - |
| `/sitemap-blog.xml` | GET | UNCLASSIFIED | none/manual | - |
| `/sitemap-courses.xml` | GET | UNCLASSIFIED | none/manual | - |
| `/sitemap-directory.xml` | GET | UNCLASSIFIED | none/manual | - |
| `/sitemap-news.xml` | GET | UNCLASSIFIED | none/manual | - |

#### Contracts / Vault (12)

| Route | Methods | Auth | Validation | Touches (tables / rpc / services) |
|---|---|---|---|---|
| `/api/contracts` | GET,POST | session (cookie/Bearer JWT via getRequestUser) | none/manual | - |
| `/api/contracts/send` | GET,POST | session (cookie/Bearer JWT via getRequestUser) | zod | - |
| `/api/contracts/webhook` | POST | HMAC (ESIGN_WEBHOOK_SECRET) | signature + handler | - |
| `/api/vault/contracts` | GET,POST | session (cookie/Bearer JWT via getRequestUser) | zod | artist_contracts |
| `/api/vault/contracts/[id]` | GET,PATCH | session (cookie/Bearer JWT via getRequestUser) | zod | artist_contracts |
| `/api/vault/contracts/[id]/download` | GET | session (cookie/Bearer JWT via getRequestUser) | none/manual | - |
| `/api/vault/contracts/[id]/draft` | POST | session (cookie/Bearer JWT via getRequestUser) | none/manual | AI |
| `/api/vault/contracts/[id]/signed` | DELETE,GET,POST | session (cookie/Bearer JWT via getRequestUser) | none/manual | artist_contracts, Storage |
| `/api/vault/contracts/analyze` | POST | session (cookie/Bearer JWT via getRequestUser) | none/manual | artist_contracts, AI,Storage |
| `/api/vault/contracts/generate` | POST | session (cookie/Bearer JWT via getRequestUser) | none/manual | artist_contracts, AI |
| `/api/vault/contracts/upload` | POST | session (cookie/Bearer JWT via getRequestUser) | none/manual | artist_contracts, Storage |
| `/api/vault/identity` | GET,PUT | session (cookie/Bearer JWT via getRequestUser) | zod | - |

#### Cron / background / telemetry (6)

| Route | Methods | Auth | Validation | Touches (tables / rpc / services) |
|---|---|---|---|---|
| `/api/cron/comp-report` | GET | CRON_SECRET (!== compare) | n/a | Resend |
| `/api/cron/resend-nudges` | GET | CRON_SECRET (!== compare) | n/a | Resend |
| `/api/events` | POST | session (cookie/Bearer JWT via getRequestUser) + rate limit | none/manual | agent_events, Resend |
| `/api/health` | GET | PUBLIC | n/a (returns config flags) | Stripe,Resend,Composio,AI,Cloudflare |
| `/api/rollup` | GET | CRON_SECRET or x-digest-key (=== compare) | date regex | - |
| `/api/track` | POST | PUBLIC (no auth, no rate limit) | hand-rolled slice | - |

#### Directory / artist / outreach (11)

| Route | Methods | Auth | Validation | Touches (tables / rpc / services) |
|---|---|---|---|---|
| `/api/artist-assets` | GET,POST | session (cookie/Bearer JWT via getRequestUser) | zod | artist_assets, Storage |
| `/api/artist-listing` | GET,PUT | session (cookie/Bearer JWT via getRequestUser) | none/manual | profiles |
| `/api/artist-listing/claim` | POST | session (cookie/Bearer JWT via getRequestUser) | none/manual | - |
| `/api/artist-profile` | GET,PUT | session (cookie/Bearer JWT via getRequestUser) | zod | profiles |
| `/api/contacts` | DELETE,GET,PATCH,POST | session (cookie/Bearer JWT via getRequestUser) + rate limit | zod | - |
| `/api/directory` | GET | session (cookie/Bearer JWT via getRequestUser) | none/manual | - |
| `/api/directory/[id]` | GET | session | id | - |
| `/api/directory/export` | GET | session (cookie/Bearer JWT via getRequestUser) | none/manual | - |
| `/api/directory/facets` | GET | PUBLIC (cached) | n/a | - |
| `/api/outreach/send` | GET,POST | session (cookie/Bearer JWT via getRequestUser) + rate limit | none/manual | smtp_send_log,user_smtp_accounts |
| `/api/submissions` | DELETE,GET,PATCH,POST | session (cookie/Bearer JWT via getRequestUser) + rate limit | zod | - |

#### EPK (3)

| Route | Methods | Auth | Validation | Touches (tables / rpc / services) |
|---|---|---|---|---|
| `/api/epk/build` | POST | PUBLIC + IP token bucket | 64KB body cap + engine normalize | - |
| `/api/epk/packages` | GET,POST | session (cookie/Bearer JWT via getRequestUser) | none/manual | epk_packages |
| `/api/epk/packages/[id]/pdf` | GET | session (cookie/Bearer JWT via getRequestUser) + rate limit | none/manual | epk_packages |

#### Royalties & secure (10)

| Route | Methods | Auth | Validation | Touches (tables / rpc / services) |
|---|---|---|---|---|
| `/api/admin/royalty-checks` | GET,POST | admin (profiles.role or bootstrap emails) | none/manual | - |
| `/api/royalties/destinations` | GET | PUBLIC static | n/a | - |
| `/api/royalties/runs` | GET,POST | session (cookie/Bearer JWT via getRequestUser) | zod | - |
| `/api/royalties/runs/[id]` | GET | session (cookie/Bearer JWT via getRequestUser) | none/manual | royalty_audit_log |
| `/api/royalties/runs/[id]/confirm` | POST | session (cookie/Bearer JWT via getRequestUser) | zod | - |
| `/api/royalties/runs/[id]/execute` | POST | session (cookie/Bearer JWT via getRequestUser) | zod | Cloudflare |
| `/api/royalty-check` | POST | session (cookie/Bearer JWT via getRequestUser) + rate limit | none/manual | Resend |
| `/api/secure/card` | GET,POST | session (cookie/Bearer JWT via getRequestUser) | none/manual | payment_method_refs, Stripe |
| `/api/secure/card/complete` | GET | session (cookie/Bearer JWT via getRequestUser) | none/manual | Stripe |
| `/api/secure/tax-id` | DELETE,GET,POST | session (cookie/Bearer JWT via getRequestUser) | zod | - |

#### Storage / files (5)

| Route | Methods | Auth | Validation | Touches (tables / rpc / services) |
|---|---|---|---|---|
| `/api/files` | GET | session (cookie/Bearer JWT via getRequestUser) | none/manual | - |
| `/api/files/[id]` | DELETE,GET | session (cookie/Bearer JWT via getRequestUser) | none/manual | agent_files, Storage |
| `/api/files/move` | POST | session (cookie/Bearer JWT via getRequestUser) | zod | - |
| `/api/folders` | GET,POST | session (cookie/Bearer JWT via getRequestUser) | zod | - |
| `/api/folders/[id]` | DELETE,PATCH | session (cookie/Bearer JWT via getRequestUser) | zod | - |
## 2-6 (in progress)
