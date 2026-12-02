# 03 - Backend, data, billing, integrations (audit 2026-12-02)

Read-only audit. Status: COMPLETE. All auth/validation columns derive from a regex pass over each `route.ts` plus manual reading of the ambiguous ones; "UNVERIFIED" marks anything not read line by line.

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

Auth notes for the table above: (a) "session" routes still use the **service-role client after the user check**, so tenancy is enforced by `.eq("user_id", user.id)` in code, not RLS. (b) The "Validation" column says "zod" when the file imports zod/`*Schema.safeParse`; "none/manual" means hand-rolled type checks or nothing (the regex pass cannot prove absence; UNVERIFIED for individual routes marked that way). (c) Routes marked UNCLASSIFIED did not match any known guard and need a human look: none remained after manual review except those explicitly overridden above. (d) `(app)/app/desks/go` (GET) is session-guarded redirect logic using the service client (read: lib/desks/server).

Rate limiting: 48 route files import `lib/rate-limit` (DB-backed `consume_rate_limit_bucket` RPC from migration 019_rate_limit_buckets, in-memory fallback). It **fails open** by design (lib/rate-limit.ts:10-11, :77, :234-236).

## 2. Data model

Method: `/scratchpad/db.py` regex-scanned all 67 files in `supabase/migrations/` (comments stripped) for `create table`, `alter table ... enable row level security`, `create policy ... on`, `revoke all on`. Results: **110 tables created, 110 with RLS enabled, 34 with >=1 policy, 76 with RLS enabled and zero policies** (deny-all to anon/authenticated; reachable only through the service-role client, which is how the app works). 3 views (`directory_listings_public`, `spine_events_public`, `spine_opportunities_public`). 6 storage buckets are created in SQL or used in code: `artist-assets` (015), `catalog-audio` (021), `artist-contracts` (024), `chat-uploads` (043), `agent-files` (044); `ceo-digests` is used by app/api/rollup/route.ts:20 but **no migration creates it** (UNVERIFIED if created manually). Every code `.from("x")` table exists in migrations (0 missing). SECURITY DEFINER functions: 002 (new-user trigger), 019 (rate limit), 031 (x2), 046 (x3), 052 (x2); credit RPCs `credits_grant/reserve/settle` (028); `ai_sync_subscription` (webhook RPC).

Policy-bearing tables (34): courses, course_progress, directory_listings, directory_lists, service_runs, visitors, catalog_tracks, academy_{progress,certificates,gamification}, products, purchases, service_previews, catalog_{splits,assets,dsp_sync}, desks, desk_{conversations,messages,items,feedback}, rostr_{project_memberships,runs,reference_log,entitlements,run_steps,usage_ledger,workspaces,registered_skills}, connect_accounts, artist_services, service_orders, royalty_{runs,audit_log}.

### 2.1 Tables by domain (migration of creation; all RLS=Y)

| Domain | Tables |
|---|---|
| Identity / profile | profiles (002), artist_assets (015), artist_listings, artist_claims (022), artist_contacts (021), artist_release_dates (033), project_workspaces, epk_packages (014), agent_projects (050), artist_folders (053), official_journeys/milestones/clicks (025) |
| Academy | courses, course_progress (001), academy_progress/certificates/gamification (003) |
| Directory | directory_listings, directory_lists (001), view directory_listings_public, artist_submissions (026), venues, venue_blocked_dates, venue_bookings, stagecraft_waitlist (049) |
| Catalog / rights spine | catalog_tracks (001), catalog_splits/assets/dsp_sync (009), spine_registrations/findings/audit_runs (037), spine_releases/release_tracks, royalty_ledger (038), spine_works/contributors/work_contributors/recording_contributors/split_versions (039), spine_events/opportunities, data_issues (042), royalty_checks (030), contract_sends (035), label_workspaces, roster_members (036) |
| Chat / agents | desks, desk_conversations, desk_messages, desk_items, desk_feedback (009b), agent_feedback (016), agent_actions (023), agent_proposals (030), chat_attachments (043), agent_files (044), tool_installations (037), user_mcp_servers (047), rag_chunks (011) |
| Rostr harness | rostr_runs, rostr_project_memberships, rostr_reference_log, rostr_entitlements (017), rostr_run_steps, rostr_usage_ledger (023), rostr_workspaces, rostr_registered_skills (048) |
| Billing / entitlements | products, purchases, stripe_events, service_previews (007), profiles.tier (008/041), token_budgets (006), legacy_token_reservations (026), agent_starter_limits (027), credit_wallets/ledger/reservations/free_pool (028), download_purchases (029), chat_message_usage (031), chat_usage_daily (032), computer_credit_tasks (044), storage_addons (052), user_ai_subscriptions (025) |
| BYOK / secrets | user_ai_keys (025), user_api_keys (032), sensitive_tokens, sensitive_access_log, payment_method_refs (046), user_smtp_accounts, smtp_send_log (051) |
| Connect / economy | connect_accounts (019), artist_services, service_orders (020) |
| Royalties runner | royalty_runs, royalty_audit_log (046) |
| Growth / email / telemetry | waitlist_leads (012), newsletter_subscribers (027), email_sends, agent_events (032), points_ledger, referral_codes, referrals, referral_earnings (034), visitors (001), rate_limit_buckets (019), service_runs (001) |
| Contracts | artist_contracts, artist_contract_events (024) |

Naming/typing observations: 27 migrations declare `user_id text` (profiles.user_id is `text primary key`, 002_profiles.sql:13, no FK to auth.users) while 14 use `uuid references auth.users(id)`; `auth.uid()::text = user_id` casts are used in policies. 56 `on delete cascade` clauses total, so text-keyed tables will not cascade on auth user deletion (data-deletion/GDPR risk; UNVERIFIED whether a separate delete job exists). Table `desks` kept its name through renames 022/045 (labels only, "agents" in UI).

### 2.2 Mermaid ER (core tables; user_id relations to auth.users/profiles omitted except profiles)

```mermaid
erDiagram
    profiles ||--o{ purchases : "user_id (text)"
    profiles ||--o{ catalog_tracks : "user_id"
    profiles ||--o{ desks : "user_id"
    profiles ||--|| credit_wallets : "user_id"
    profiles ||--o{ credit_ledger : "user_id"
    profiles ||--o{ credit_reservations : "user_id"
    profiles ||--o| user_ai_keys : "user_id"
    profiles ||--o{ user_api_keys : "user_id"
    profiles ||--o{ connect_accounts : "user_id"
    products ||--o{ purchases : "product_slug"
    products ||--o{ service_previews : "product_slug"
    credit_reservations ||--o{ computer_credit_tasks : "reservation_id"
    desks ||--o{ desk_conversations : "desk_id"
    desks ||--o{ desk_items : "desk_id"
    desk_conversations ||--o{ desk_messages : "conversation_id"
    desk_conversations ||--o{ desk_items : "conversation_id"
    catalog_tracks ||--o{ catalog_splits : "track_id"
    catalog_tracks ||--o{ catalog_assets : "track_id"
    catalog_tracks ||--o{ catalog_dsp_sync : "track_id"
    catalog_tracks ||--o{ artist_contracts : "track_id"
    artist_contracts ||--o{ artist_contract_events : "contract_id"
    artist_contracts ||--o{ contract_sends : "vault_contract_id"
    spine_works ||--o{ spine_work_contributors : "work_id"
    spine_contributors ||--o{ spine_work_contributors : "contributor_id"
    spine_releases ||--o{ spine_release_tracks : "release_id"
    catalog_tracks ||--o{ spine_release_tracks : "track_id"
    rostr_runs ||--o{ rostr_run_steps : "run_id"
    rostr_runs ||--|| rostr_usage_ledger : "run_id"
    artist_services ||--o{ service_orders : "service_id"
    directory_listings ||--o{ artist_contacts : "directory_listing_id"
    label_workspaces ||--o{ roster_members : "workspace_id"
    royalty_runs ||--o{ royalty_audit_log : "run_id (UNVERIFIED FK)"
    profiles {
        text user_id PK
        text email
        text tier "free|all_access|pro|label"
        text subscription_status
        int subscription_seats
        text role "admin via 020"
    }
    products {
        text slug PK
    }
    purchases {
        text user_id
        text product_slug FK
        text stripe_session_id UK
        int amount_cents
    }
    credit_wallets {
        uuid user_id PK
        bigint plan_credits
        bigint free_credits
        bigint paid_credits
    }
```

(ER shows documented FKs from `references` clauses plus the logical text `user_id` joins; `royalty_runs` to `royalty_audit_log` FK is not confirmed.)

### 2.3 RLS findings (detail in section 6)

- 76 tables are deny-all without policies. Safe only while no migration grants table privileges to anon/authenticated (no such grants found for those tables; only `grant select` on rostr_*, royalty_*, catalog_*, directory views, and 004's explicit grants).
- 001_init.sql:189-194 shipped `for all using (true)` placeholder policies on 6 tables; 004_rls_hardening.sql:67-72 drops them. Safe on ordered replay.
- `connect_accounts_service_role` (019_stripe_connect.sql:35-39) and `service_orders_service_role` (020_artist_services_economy.sql:87-91) are `for all using (true) with check (true)` with **no `to service_role`**, so they apply to every role.

## 3. Billing and entitlements

**Tiers and prices as coded** (lib/products.ts:113-137, lib/tiers.ts):

| Tier | Price | Status |
|---|---|---|
| free | $0 | 20 assistant messages/day on free models (lib/agent/usage FREE_DAILY_MESSAGES; anon trial 3 msgs, lib/chat-quota.ts:20) |
| all_access | $20/mo (ALL_ACCESS_PRICE_CENTS=2000, products.ts:113) | live; 1000 plan credits/mo; 50 GB storage |
| pro | $200/mo (PRO_PRICE_CENTS=20000, products.ts:126) | 4000 credits/mo (derived, flagged "coordinator should confirm" in lib/credits/pricing.ts:comment); 200 GB |
| label | $25/seat/mo (LABEL_PRICE_CENTS=2500, products.ts:136) | PLANNED/waitlist only, checkout returns 503 (checkout/route.ts:88); 3000 credits; 250 GB |
| ai-regular / ai-unlimited | $19.99 / $199.00 (lib/ai/plans.ts:3-4) | separate plan system, gated by ARTISPRENEUR_AI_PLANS_ENABLED (checkout/route.ts:114) |
| One-time | EPK Builder $19.99 (products.ts:261), EPK Update $5.99 (:262), directory download $19.99 (products.ts:140), Catalogue skills $9 | purchasable |
| Credit packs | 500/$5, 2000/$20, 5000/$50 (lib/credits/pricing.ts:CREDIT_PACKS); 1 credit = $0.01; margin 1/0.70 | live when ARTISPRENEUR_CREDITS_ENABLED |
| Storage add-ons | +100GB $4.99, +500GB $14.99, +1TB $24.99 (lib/storage/plans.ts:46-48) | PLACEHOLDER prices; off unless ARTISPRENEUR_STORAGE_ADDONS_ENABLED=true and Stripe prices exist |

Stale/contradictory price text: migration 008_subscription_tiers.sql comments say `all_access ($9.99/mo)` and `label ($99/mo per artist seat)`; code says $20 / $25. products.ts comment at lines 11 and ~199 mention "create-an-epk ($29)" vs code 1999. RevenueCat webhook defaults to 9.99 (revenuecat/route.ts:83).

**Credit ledger** (028_credit_wallet.sql): `credit_wallets` (3 buckets: plan/free/paid, CHECK >=0), `credit_ledger` (bucket + reason enum starter_grant|plan_grant|purchase|usage|refund|adjustment), `credit_reservations` (from_plan/from_free/from_paid, charged), `credit_free_pool` (global daily free-credit spend cap, default 3000/day, env ARTISPRENEUR_FREE_POOL_DAILY_CREDITS). Atomic SQL functions `credits_grant`, `credits_reserve`, `credits_settle` called via RPC from lib/credits/server.ts (:45,:91,:141,:155). Flow: reserve (RUN_RESERVE_MIN 3 .. MAX 40) before model call, settle to real AI Gateway cost x MARGIN afterward (gatewayCostUsd, :110). Credit pack grant is idempotent per Stripe checkout session in SQL; webhook returns 500 on failure so Stripe retries (billing/webhook/route.ts:127-152). A parallel legacy token-budget system exists (006 token_budgets, 026 legacy_token_reservations, lib/ai/paid-budget.ts reservePaidAi/settlePaidAi) used when credits are off. Starter grant: 100 credits.

**Stripe flow**: `/api/billing/checkout` (session + rate limit + zod) resolves product, refuses unavailable tiers with 503 (no inline `price_data` for ladder tiers; env price IDs or synced lookup-key prices only; checkout/route.ts:28-33,139-155), creates Checkout Session; points discount can switch to inline price (route.ts:174-221). `/api/billing/portal` opens Customer Portal. Fulfillment is **webhook only** (`/api/billing/webhook`, 478 lines, maxDuration 30 in vercel.json). Tier derived from subscription line items on `customer.subscription.updated` (lib/stripe-tiers.ts; highest tier wins; unknown -> keep stored tier). Handled events: checkout.session.completed/expired, charge.refunded, charge.dispute.closed, customer.subscription.created/updated/deleted, invoice.payment_failed.

**Webhook verification**: Stripe billing + both Connect webhooks use `stripe.webhooks.constructEvent` on the raw body (billing/webhook/route.ts:63; connect/webhooks/subscriptions:49; thin webhook uses a thin-event parser, UNVERIFIED line-level). Missing secret returns 400 (billing :51-55). Idempotency: `stripe_events(event_id PK)` insert-first, 23505 -> skip (billing :177-182; connect :60-63). RevenueCat: static `Authorization: Bearer REVENUECAT_WEBHOOK_SECRET`, timing-safe compare (revenuecat/route.ts:13-17); this is a shared secret, not a payload signature, and has no per-event dedupe beyond `purchases` upsert key `rc_<event.id>`. ESIGN webhook: HMAC via handleContractWebhook with ESIGN_WEBHOOK_SECRET. Worker callbacks: HMAC (audience "app") via readSignedJobRequest.

**Fail closed**: `getTier` defaults to "free" on any error (lib/entitlements.ts:69-75); `asTier` coerces unknown to free (lib/tiers.ts); `authorizeServiceRun` returns DENIED on every error path (entitlements.ts:169-222: free-skill -> purchase -> tier>=all_access -> atomic-ish preview quota); `hasDirectoryUnlock` false on error (:230-242). Chat route: BYOK settings unavailable -> 503 "No AI credits were used" (chat/route.ts:410-413); free tier messages bounded. Counter-examples (fail-open): rate limiter (above); Stripe webhook swallows handler errors (section 6).

**BYOK**: two parallel stores: `user_ai_keys` (025, lib/ai/user-key.ts, `/api/settings/ai-key`; one key per user) and `user_api_keys` (032, lib/byok.ts, `/api/byok`; per-provider, preferred key). Encryption: AES-256-GCM, 12-byte random IV, AAD `artispreneur:byok:v1:<userId>:<provider>`, master key `BYOK_ENCRYPTION_KEY` (64 hex), envelope `v1.iv.tag.ciphertext` (lib/ai/key-crypto.ts). Keys never returned to client (metadata only, listByokKeys). SSRF guard on user base URLs (lib/byok-url.ts: private/loopback/link-local blocked, https required, DNS pre-check in testByokKey; documented residual DNS-rebinding gap lib/byok-url.ts:32-36). BYOK chat is excluded from Langfuse telemetry (chat/route.ts:990-991). Consent gate lib/ai/byok-consent.ts. User SMTP passwords: same pattern with DNS-pinned connect (lib/email/smtp.ts:102-143). Tax IDs/cards: `SENSITIVE_DATA_KEY` envelope (lib/secure/crypto.ts), card data via Stripe SetupIntent refs only (`payment_method_refs`: brand/last4).

## 4. Third-party integrations and env reconciliation

| Integration | How called | Env var names |
|---|---|---|
| Supabase | `@supabase/ssr` (cookies, anon) + `@supabase/supabase-js` service client; raw REST `fetch` in app/api/track and app/api/rollup | SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY |
| Stripe (+Connect v2, thin events) | `stripe` SDK (lib/stripe.ts:40, lib/stripe-connect.ts:60, no apiVersion pinned) | STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, STRIPE_CONNECT_WEBHOOK_SECRET, STRIPE_THIN_WEBHOOK_SECRET, STRIPE_PRICE_ALL_ACCESS_MONTHLY, STRIPE_PRICE_PRO_MONTHLY, STRIPE_PRICE_PER_RELEASE, STRIPE_SUBSCRIPTION_PRICE_ID |
| RevenueCat | `@revenuecat/purchases-js` client (lib/revenuecat.ts); server webhook | REVENUECAT_WEBHOOK_SECRET, NEXT_PUBLIC_REVENUECAT_PUBLIC_KEY (falls back to a hard-coded `test_` key, lib/revenuecat.ts:15-18) |
| Vercel AI Gateway / AI SDK | `ai` generateText/streamText via lib/ai/provider.ts, model-router | AI_GATEWAY_API_KEY, AI_MODEL, AI_PROVIDER, AI_VISION_MODEL, VERCEL_OIDC_TOKEN |
| Free pool providers | OpenRouter (11 refs), Groq, Gemini, Ollama, xAI | OPENROUTER_API_KEY, GROQ_API_KEY, GEMINI_API_KEY, GOOGLE_GENERATIVE_AI_API_KEY, OLLAMA_BASE_URL, ARTISPRENEUR_*_MODEL |
| Resend | `resend` SDK (lib/email/service.ts:15-26), no-op without key; crons | RESEND_API_KEY, RESEND_FROM_EMAIL, OPERATOR_ALERT_EMAIL |
| User SMTP | nodemailer-style pinned sockets (lib/email/smtp.ts) | none (per-user rows) |
| Composio | REST backend.composio.dev v3.1 (lib/composio.ts) | COMPOSIO_API_KEY |
| HubSpot | client script/portal id only in app/layout.tsx; token used by Cloudflare agent registry, not Next code | NEXT_PUBLIC_HUBSPOT_PORTAL_ID, HUBSPOT_ACCESS_TOKEN |
| PostHog | `posthog-js` (app/layout.tsx provider) + server capture (lib/analytics/posthog-server.ts) | NEXT_PUBLIC_POSTHOG_KEY, NEXT_PUBLIC_POSTHOG_HOST |
| Sentry | @sentry/nextjs (3 config files, next.config.mjs:100-115) | SENTRY_DSN, NEXT_PUBLIC_SENTRY_DSN, SENTRY_AUTH_TOKEN, SENTRY_ORG, SENTRY_PROJECT |
| Langfuse | OTel span processor (instrumentation.ts) | LANGFUSE_PUBLIC_KEY, LANGFUSE_SECRET_KEY, LANGFUSE_BASE_URL |
| Cloudflare agents Worker | HTTPS + `x-agent-secret` (lib/rostr/cloudflare.ts; lib/agents/cf-agents-worker); durable jobs HMAC | CF_AGENTS_URL, CF_AGENTS_SECRET, LONG_RUN_BACKEND, LONG_RUN_TRIGGERS, AGENT_JOBS_APP_URL; code ALSO reads CLOUDFLARE_AGENT_URL, CLOUDFLARE_AGENT_SECRET, CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_BROWSER_API_TOKEN, BROWSER_CDP_URL/TOKEN |
| E-sign (DocuSeal-style) | REST (lib/contracts/provider.ts) + webhook | ESIGN_API_TOKEN, ESIGN_BASE_URL, ESIGN_WEBHOOK_SECRET, ESIGN_TEMPLATE_* |
| HeyGen / HyperFrames | video render | HEYGEN_API_KEY, HEYGEN_API_URL, HYPERFRAMES_API_KEY |
| The MLC / MusicBrainz / ASCAP/BMI/SoundExchange registries | public lookups (portal.themlc.com, musicbrainz.org) | MLC_API_BASE_URL, MLC_API_KEY, MLC_API_TOKEN, MUSICBRAINZ_USER_AGENT |
| Diagrid | durable workflows | DIAGRID_API_KEY, DIAGRID_APP_ID, DIAGRID_AGENT_RUNNER_URL |
| Studio (Vercel sandbox) | session tokens | STUDIO_SESSION_SECRET, STUDIO_URL, VERCEL_SANDBOX_TOKEN, VERCEL_TOKEN |
| Embeddings/RAG | provider API | EMBEDDING_API_KEY, RAG_EMBEDDINGS, RAG_EMBEDDING_MODEL |
| OAuth (Supabase OAuth server for MCP) | `supabase.auth.oauth.*` | GOOGLE_OAUTH_ENABLED (code) vs NEXT_PUBLIC_GOOGLE_AUTH_ENABLED (.env.example) |

Reconciliation method: `grep -rhoE "process\.env\.[A-Z0-9_]+"` over app, lib, middleware.ts, instrumentation.ts, sentry configs, components, agents, next.config.mjs (+ `process.env["X"]` form) = 107 names; `.env.example` (288 lines) = 106 names.

**Used in code but NOT in .env.example** (real gaps; excluding runtime built-ins NODE_ENV, PORT, NEXT_RUNTIME, VERCEL, VERCEL_ENV, VERCEL_GIT_COMMIT_SHA, NEXT_PUBLIC_VERCEL_ENV): `SUPABASE_URL`, `SUPABASE_ANON_KEY` (only NEXT_PUBLIC_ variants documented; middleware.ts:100 reads the non-public one only), `RESEND_API_KEY` (only mentioned in a comment at .env.example:229), `SENSITIVE_DATA_KEY` (tax-ID vault key, lib/secure/crypto.ts:16), `ROYALTIES_RUNNER_ENABLED`, `ROYALTIES_ALLOW_UNVERIFIED_TEMPLATES`, `GOOGLE_OAUTH_ENABLED`, `ARTISPRENEUR_AI_PLANS_ENABLED`, `ARTISPRENEUR_API_BASE_URL`, `ARTISPRENEUR_INTERNAL_API_KEY`, `ARTISPRENEUR_OPENAI_MODEL`, `ARTISPRENEUR_SELECTABLE_MODELS`, `USER_MCP_TOOLS_ENABLED`, `OPENAI_APPS_CHALLENGE_TOKEN`, `CLOUDFLARE_AGENT_URL/SECRET`, `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_BROWSER_API_TOKEN`, `BROWSER_CDP_URL`, `BROWSER_CDP_TOKEN`, `CHROMIUM_PATH`, `DIAGRID_API_KEY/APP_ID/AGENT_RUNNER_URL`, `MUSICBRAINZ_USER_AGENT`, `DEV_PREVIEW_NOSTRICT`, `NEXT_PUBLIC_ARTIE_TIP_DWELL_MS`, `NEXT_PUBLIC_FREE_POOL_NOTICE`, `NEXT_PUBLIC_INTAKE_SHORT`, `VERCEL_OIDC_TOKEN`, `VERCEL_SANDBOX_TOKEN`, `VERCEL_TOKEN`.

**Documented but no direct `process.env.X` read in app/lib** (several are read dynamically via lib/env.ts or by scripts/cloudflare/SDKs, so only these are plausibly dead; UNVERIFIED beyond grep): confirmed with zero hits repo-wide (excluding docs/tests): `ARTISPRENEUR_FREE_DAILY_MESSAGES`, `ARTISPRENEUR_FREE_CHAT_PATH`, `CATANA_WEBHOOK_URL`, `FREE_POOL_GOOGLE_API_KEY`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`. Read only via helpers/other dirs (not dead): AFFILIATE_URL_* (lib/official/journey.ts), AGENT_JOBS_APP_URL, ARTISPRENEUR_COMPUTER_USE_ENABLED, ARTISPRENEUR_FREE_POOL_DAILY_CREDITS, ARTISPRENEUR_STORAGE_ADDONS_ENABLED, ATTACHMENT_OCR_ENABLED, ESIGN_*, EVAL_JUDGE_MODEL (scripts/evals), GEMINI_API_KEY/GOOGLE_GENERATIVE_AI_API_KEY/RESEND_FROM_EMAIL/LANGFUSE_BASE_URL (lib/env.ts), HUBSPOT_ACCESS_TOKEN (cloudflare/), OTEL_EXPORTER_OTLP_* and SENTRY_ORG/PROJECT (consumed implicitly by @vercel/otel and the Sentry build plugin).

Secrets hygiene: `.env.local` is git-ignored (`git check-ignore` confirmed); only `.env.example` is tracked and holds no secret values (non-empty entries are model names/URLs). Hard-coded RevenueCat `test_...` public SDK key in lib/revenuecat.ts:15 (public-type key, low risk but a sandbox fallback in prod code).

## 5. Observability

- **Langfuse**: `instrumentation.ts` (nodejs runtime) calls `validateEnv()` (lib/env.ts), registers `@vercel/otel` with serviceName "artispreneur", adds `LangfuseSpanProcessor` (lib/observability/langfuse.ts) only when LANGFUSE_PUBLIC_KEY and SECRET_KEY are set; AI SDK telemetry via `registerTelemetry(new OpenTelemetry())`. Per-call `telemetry: { functionId, isEnabled }`: chat enabled only when not BYOK and not free tier (app/api/chat/route.ts:990-991); router and agent-grok explicitly disabled (router/v1/chat/completions:248; agent-grok:100). `flushLangfuse()` exists for serverless flush; whether routes call it is UNVERIFIED.
- **Sentry**: sentry.client/server/edge configs; enabled only with DSN; server traces 20% prod, client 10%, replay 0% sessions / 100% on error with maskAllText + blockAllMedia; release = VERCEL_GIT_COMMIT_SHA; build plugin wraps next.config.mjs only when DSN present (next.config.mjs:100-115). Error scrubbing/`beforeSend` not reviewed (UNVERIFIED).
- **PostHog**: browser provider in app/layout.tsx + components; server capture via lib/analytics/posthog-server.ts (6 route importers: checkout, credits/storage/downloads checkout, desks items, gpt documents); active only with NEXT_PUBLIC_POSTHOG_KEY. Funnel helper lib/analytics/funnel.ts. First-party analytics also written to `visitors` via /api/track and rolled up by /api/rollup into storage bucket `ceo-digests`.
- Cost logging: `logRun` (lib/cost.ts) to a runs table from chat and agent-job callback; Vercel cron schedules in vercel.json: resend-nudges 14:00 UTC, comp-report 15:00 UTC; `maxDuration`: chat 300, billing webhook 30, directory export 60, services/run 60, rollup 60. Note: /api/rollup has no cron entry in vercel.json (triggered externally with CRON_SECRET or x-digest-key; UNVERIFIED scheduler).
- Health: /api/health is public (see finding L1).

## 6. Findings

Severity: H = fix before launch; M = should fix; L = hygiene. Line refs are repo-relative.

### High

- **H1 RLS policy applies to all roles on connect_accounts and service_orders.** `supabase/migrations/019_stripe_connect.sql:35-39` and `020_artist_services_economy.sql:87-91` create `for all using (true) with check (true)` policies with no `to service_role`. In Postgres a policy without `TO` applies to PUBLIC, and neither migration revokes table privileges from anon/authenticated, so (given Supabase default grants) any holder of the public anon key could read/modify every user's Stripe connected-account mapping (`connect_accounts.user_id` <-> `stripe_account_id`) and every service order (brief, delivery files, status). `service_role` bypasses RLS anyway, so these policies are unnecessary. Production grants UNVERIFIED (verify with `\dp public.connect_accounts`). Fix: new migration dropping both policies (and `revoke all ... from anon, authenticated` where writes are server-only).
- **H2 Paid directory contacts readable by any signed-in user at the DB layer.** `004_rls_hardening.sql:106-108` + `:137` grant `select` on `directory_listings` (includes `contact_email`, `contact_phone`, 001_init.sql:80-81) to `authenticated` with `using (true)`. The app gates contacts/CSV on All-Access or the $19.99 `directory-download` purchase (`hasDirectoryUnlock`, lib/entitlements.ts:230-242), but a free user can query PostgREST directly with their JWT and bypass the paywall. (Product comments in 001_init.sql:5-6 describe this as intentional "account-creation incentive", which contradicts entitlements.ts and checkout/route.ts:85 saying contacts are free for signed-in artists; decide and make DB and code agree.)
- **H3 Unauthenticated demo endpoint returns fabricated data.** `app/api/rostr/compress/route.ts:14-60` returns hard-coded "verified" results (`plan: "ai-unlimited"`, `verified: true`, invented venues/capacities such as "The Greek Theatre ... 5900", lines 17 and 33) to anonymous callers, no auth, no rate limit. Violates AGENTS.md rule 1 (no mock data). Also `app/api/rostr/qa/route.ts` (public GET/POST) runs an in-process self-audit (maxDuration 60) and returns raw `err.message`; `app/api/rostr/pop/route.ts` defaults owner to "Patrick Diamitani"/"Diamitani Industries, Inc." for anonymous callers. Gate behind admin or delete.

### Medium

- **M1 Stripe webhook swallows handler failures after recording the event.** `app/api/billing/webhook/route.ts:177-192` inserts `stripe_events` first, then `:469-475` catches any handler error and returns `200 {received:true}`. Tier changes for `customer.subscription.created/updated/deleted` and `invoice.payment_failed` (cases at :363-465) are therefore lost permanently on a transient DB error (Stripe never retries, dedupe row blocks replay). Credit packs/AI plan/storage/downloads are correctly 500-and-retry (:86-168). Also a non-23505 insert failure is logged and processing continues (:184-190), which is fine for once-only but can double-process on retry. Fix: delete the dedupe row on handler error and return 500, or insert the ledger row last.
- **M2 RevenueCat webhook trusts product-name substrings and can clobber Stripe state.** `app/api/billing/webhook/revenuecat/route.ts:66` marks any product whose id contains "pro", "monthly", "yearly" or "lifetime" as the paid entitlement, sets `tier: "all_access"` (:94) for it, and on EXPIRATION sets `tier: "free"` (:108) regardless of an active Stripe subscription. No `event_timestamp_ms` ordering check; static bearer secret rather than signed payload; `price_in_purchased_currency || 9.99` writes a fabricated amount into `purchases` (:83, violates no-invented-numbers rule and contradicts $20 price). Entitlement id "artispreneur_pro" maps to tier all_access although a distinct `pro` tier exists.
- **M3 academy_certificates / academy_gamification are client-writable.** `003_academy.sql:58-67` create `for all ... with check (auth.uid() = user_id)` own-row policies and 004/052 do not revoke authenticated writes (no revoke recorded for these tables), so a signed-in user can insert their own certificate rows or set own XP/points directly with the anon key; `/api/academy/verify/[code]` (public) would then "verify" it. Fix: select-only policies, server-side writes via /api/academy/quiz. Production grants UNVERIFIED.
- **M4 Unauthenticated storefront checkout accepts any connected account id.** `app/api/connect/checkout/route.ts:12-60` (POST, no auth, no rate limit) takes `accountId` (must only start with `acct_`) and `priceId` from the body and creates a destination/direct-charge Checkout Session with a platform application fee; it does not confirm the account exists in `connect_accounts` or has the product listed. Also returns a **mock checkout URL** (`cs_test_mock_...`, :57) when Stripe is unconfigured (violates AGENTS.md rule 1). Impact beyond fee abuse/session spam UNVERIFIED.
- **M5 Public write endpoints without rate limiting.** `/api/track` (app/api/track/route.ts, service-role REST; read-modify-write on `visitors.meta` is racy and any caller can create unlimited visitor rows), `/api/waitlist` (anon allowed, inserts `waitlist_leads`, no limiter found), `/api/rostr/compress`, `/api/rostr/qa`, `/api/rostr/pop`. `/api/agent/preview` and `/api/intent` rate-limit by `x-forwarded-for` (client-controllable behind some proxies; on Vercel it is overwritten, UNVERIFIED), and agent/preview **fails open** when the limiter throws (app/api/agent/preview/route.ts:50-53) while calling a paid model.
- **M6 Rate limiter fails open globally.** lib/rate-limit.ts:10-11, :77, :124-132, :234-236: RPC failure falls back to per-instance memory (not shared across serverless instances) or allows outright. Expensive endpoints (chat 300 s, harness execute, vault AI routes) are only as protected as that RPC.
- **M7 Env var gaps can silently disable auth refresh.** middleware.ts:100-101 reads only `SUPABASE_URL`/`SUPABASE_ANON_KEY`; `.env.example` documents only the `NEXT_PUBLIC_` variants (lines 119-120), and `app/api/auth/signout/route.ts:12` also lacks the NEXT_PUBLIC fallback (sign-out silently fails to clear the session if only NEXT_PUBLIC vars are set). Other routes use a fallback (`lib/supabase/server.ts:17-29`). `SENSITIVE_DATA_KEY` and `RESEND_API_KEY` are required for features but undocumented.
- **M8 Free-preview quota is not atomic.** lib/entitlements.ts:206-216 reads `used_count` then upserts `used+1`; concurrent requests can both pass (quota overrun). Paid-skill gate otherwise fail-closed.
- **M9 Admin bootstrap by hard-coded email.** lib/admin.ts:23-34 grants admin to two hard-coded operator emails with no `profiles.role` check or email-verification assertion beyond Supabase auth; comment says to remove once role column verified in prod (020 shipped). Admin APIs (`/api/admin/*`, 5 routes) rely on it.
- **M10 Mixed user_id typing / no FK for 27 migrations.** See 2.1; deleting an auth user will not cascade to text-keyed tables (PII retention).

### Low

- L1 `/api/health` (app/api/health/route.ts) is public and exposes Supabase project ref, Stripe live/test mode, and which providers are configured; reduce to `{ok:true}` or require CRON_SECRET.
- L2 Non-timing-safe secret comparisons: cron routes `provided !== secret` (app/api/cron/comp-report/route.ts:22, resend-nudges/route.ts:23), rollup `auth === Bearer ...` (app/api/rollup/route.ts:51). RevenueCat route uses timingSafeEqual correctly.
- L3 Unbounded per-user selects: `app/api/catalog/route.ts:44-50`, `catalog/export/route.ts:34-40`, `projects/route.ts:56-60`, `artist-assets/route.ts:41-45` have no `.limit/.range` (Supabase caps at 1000 rows by default, so large catalogs silently truncate). Also error strings leak DB messages (`catalog/route.ts` "Catalog read failed: ${error.message}", `catalog/export` returns `error.message`).
- L4 12 stray numbered duplicates look like abandoned copies: app/api/chat/11-route.ts, app/api/harness/runs/15-route.ts, app/api/settings/ai-key/7-route.ts, app/(app)/app/settings/10-page.tsx, lib/ai/{2-user-key,3-provider,4-plans,5-entitlement,6-paid-budget}.ts, lib/rostr/{12-text-worker,13-hub,14-skills}.ts. Not routable (not named route.ts) but they diverge from live code (11-route.ts telemetry check differs from route.ts:991) and may be imported by mistake. Imports UNVERIFIED.
- L5 Migration numbering: no gaps (001-053) but **12 duplicate numeric prefixes** (019, 020, 021, 022, 023, 025, 026, 027, 030, 037, 044, 052) plus `009b`/`014b` suffix files; replay order depends on filename sort (e.g. `019_rate_limit_buckets` before `019_stripe_connect`). Works today; fragile for Supabase CLI which keys on the numeric version (duplicate versions collide in `schema_migrations`). Apply-state in prod UNVERIFIED.
- L6 Non-idempotent migrations: 026_legacy_atomic_budget.sql:2 and 027_xai_starter.sql:6 `create table` without `if not exists`; 001_init.sql:189-194 and 009_catana_catalogue.sql create policies without a preceding `drop policy if exists` (re-run errors). 045 is "run once in SQL editor" update statements (idempotent by predicate). Others pass the check.
- L7 `lib/revenuecat.ts:15,18` falls back to a hard-coded RevenueCat `test_` SDK key if the public key env is unset (production could run against sandbox without any error).
- L8 No `apiVersion` pinned on `new Stripe(key)` (lib/stripe.ts:40, lib/stripe-connect.ts:60): behavior follows account default API version.
- L9 `ceo-digests` storage bucket is not created or policy-managed in migrations (app/api/rollup/route.ts:20).
- L10 Service-role usage in client-reachable code: **none found** in `"use client"` files (grep of createServiceClient/SERVICE_ROLE across client components returned only server components/pages); no `NEXT_PUBLIC_*SECRET|SERVICE|TOKEN` vars. Router/GPT connection keys are signed with `SUPABASE_SERVICE_ROLE_KEY` as the HMAC secret (lib/gpt/auth.ts:12-13, import-dsp/route.ts snapshot signing): rotating the service key invalidates all connection keys, and key reuse across purposes is a design smell.
- L11 No explicit CSRF/Origin check on cookie-authenticated mutating routes except oauth/*, auth/*, downloads/checkout, connect/*, harness (Origin check seen in at least 10 route files; list was truncated, rest UNVERIFIED); relies on Supabase SameSite=Lax cookies (UNVERIFIED cookie attributes).

### Checked and OK (for the record)
Stripe webhooks verify signatures on raw body and dedupe; cron routes refuse when `CRON_SECRET` unset (503); worker callbacks require HMAC; SMTP and BYOK URLs have SSRF guards; `.env.local` is ignored; every referenced table exists in migrations; all 110 tables have RLS enabled; AI/credit/entitlement gates default to deny on error; all 200 routes accounted for in section 1.
