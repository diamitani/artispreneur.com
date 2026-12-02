# 06 — Live infrastructure as-is (audit date 2026-12-02)

Method: read-only MCP calls (Vercel, Supabase, Cloudflare) plus repo files. No writes, no env var values read, no user rows selected (aggregate counts and metadata only). Anything not directly observed is marked UNVERIFIED.

## 1. Inventory

| Service | Resource (non-secret) | Region / plan | Purpose | Evidence |
|---|---|---|---|---|
| Vercel team | `gptpat` (`team_oapewDYu0AulFXlrwKCX9ggY`), the only team | plan UNVERIFIED | Hosts all of Patrick's projects (20 listed, incl. unrelated GTM/civic projects, not touched) | `Vercel.list_teams`, `list_projects` |
| Vercel project | `artispreneur-com` (`prj_iRAiSifaRVahCdSQV54ZCjXfHOLD`), Next.js, Node 24.x, created 2026-09-20 | build region `iad1` (from get_deployment); plan UNVERIFIED | Production site www.artispreneur.com | `get_project`, `get_deployment` |
| Vercel project (related, not audited) | `artistepks-com`, `epk-service`, `stagecraft`, `npao-platform` | n/a | Sibling products; possibly related to Artispreneur but outside this slice. UNVERIFIED | `list_projects` |
| Vercel cron | `/api/cron/resend-nudges` 14:00 UTC, `/api/cron/comp-report` 15:00 UTC | n/a | Daily nudges and report | repo `vercel.json` (live cron registration UNVERIFIED) |
| Supabase project | `website` (`nzkhlyqikntykqnlerkj`), ACTIVE_HEALTHY, Postgres 17.6.1.063 | us-east-2; plan UNVERIFIED | Production DB (matches repo tables: profiles, service_runs, purchases, desks, catalog_tracks, artist_contracts) | `Supabase.list_projects`, `get_project`, `list_tables` |
| Supabase project (other) | `epk_builder` (`ikddseyrditiuleapanq`), INACTIVE (paused), us-east-1 | n/a | Legacy; possibly source for the `artistepks` schema. Not touched | `list_projects` |
| Supabase project (other) | `contract_agent` (`tzoayurzzbxzyaadcrqb`), INACTIVE (paused), us-east-2 | n/a | Legacy contract agent. Not touched | `list_projects` |
| Supabase edge functions | none (`functions: []`) | n/a | Repo has no `supabase/functions` either; consistent | `list_edge_functions` |
| Cloudflare Worker | `artispreneur-agents` (tag `04be75aa...`), created 2026-11-30, modified 2026-12-01 | Workers; plan UNVERIFIED | Agents backend (58 agents). `/healthz` returned `{"ok":true,"agents":58,"configured":true,"model_provider":"vercel"}` | `workers_list`, `curl` on workers.dev |
| Cloudflare Worker | `artispreneur-agent-runtime` (created 2026-11-23, modified 2026-11-28) | n/a | Name suggests Artispreneur; NOT in repo wrangler config. Purpose UNVERIFIED (code not read) | `workers_list` |
| Cloudflare Worker | `artispreneur` (created and modified 2026-10-30) | n/a | Name suggests Artispreneur; not in repo. Purpose UNVERIFIED | `workers_list` |
| Cloudflare Worker | `salesgency-gtm-harness` | n/a | Not Artispreneur; ignored | `workers_list` |
| Cloudflare KV / D1 | none (0 namespaces, 0 databases) | n/a | none | `kv_namespaces_list`, `d1_databases_list` |
| Cloudflare R2 | UNVERIFIED: API returned 403, code 10042 "Please enable R2 through the Cloudflare Dashboard" (R2 not enabled on the account) | n/a | none | `r2_buckets_list` |
| Cloudflare Durable Object / Analytics Engine / AI Gateway | DO class `ArtispreneurAgent` (SQLite), dataset `artispreneur_agent_events`, AI Gateway `artispreneur-agents` | n/a | Declared in `cloudflare/wrangler.jsonc` and DEPLOY.md; live existence not queryable with the tools used. UNVERIFIED | repo files |
| Vercel AI Gateway | key "artispreneur-agents Cloudflare Worker" (value not read) | n/a | Model gateway for the Worker and the site | `cloudflare/DEPLOY.md` (UNVERIFIED live) |
| Other SaaS named in AGENTS.md | Stripe, RevenueCat, Langfuse, Sentry, PostHog, Resend | n/a | Not inspected in this slice | UNVERIFIED |

## 2. Production deployment state

Latest production deployment (READY):
- `dpl_8WUYfpvNVJQ879eNqn4NW8KKXTri`, created 2026-12-02 16:56:20Z, state READY, target production.
- Commit `9d6e51a` on `main`: "Contracts: real AI drafting from a prompt or document, and verified analysis (#294)". Matches repo `HEAD` of the checkout (same SHA).
- Three earlier production deploys on 2026-12-02 (#289/#292/#293) all READY.

In flight: `dpl_DeryWzpJ...` (preview, branch `claude/serene-albattani-qmk58g`, commit `5273980`, "migration 053 runs even if earlier Files migrations are missing") was BUILDING at 17:23Z. Not production.

Failures: no deployments in state ERROR. One CANCELED preview (`dpl_4HsXsdEg...`, same claude branch, 2026-12-02 16:31Z). Among the last 10 production deploys, six older ones (2026-09 to 2026-11-19) are state BLOCKED (e.g. "Enable connected MCP write tools...", "Show real tool receipts..." on 2026-11-19). BLOCKED means Vercel did not build them; the cause is not exposed by these tools, UNVERIFIED (a gap of about 13 days with no READY production deploy before 2026-12-02 is visible in this 10-item window).

Domains (all `verified: true`): `www.artispreneur.com` (primary), `artispreneur.com` (redirects to www; live check returned 307 to https://www.artispreneur.com/), `artispreneur-com.vercel.app`. Live `GET https://www.artispreneur.com/` returned HTTP 200 with a valid certificate (curl ssl_verify_result=0). DNS provider and record details UNVERIFIED (not queried).

Project protection: SSO protection enabled for `all_except_custom_domains` (previews protected, custom domains public); password protection off; trusted IPs off.

Runtime errors, `get_runtime_errors` last 72h request (groups returned span back to Oct; counts are lifetime-of-group, not strictly 72h). 5 groups:
1. `[stagecraft] venue list failed: Could not find the table 'public.venues' in the schema cache`, count 6, routes `/venues`, last seen 2026-12-02 03:29Z. Root cause: migration 049 (stagecraft) not applied in production (see section 3).
2. `[stagecraft] deposit reconcile failed`, count 2, `/api/stagecraft/bookings`, last 2026-11-30.
3. AI SDK `generateObject` deprecation warning, count 1, `/api/catalog/upload/complete` (non-fatal).
4. AI SDK warning-system notice, count 1, same route (non-fatal).
5. `[api/chat] stream error` on route `openrouter-free`, free model `liquid/lfm-3-1.7b:free`, "Failed after 3 attempts", count 1, 2026-12-01 20:21Z.

## 3. Supabase state (project `website`)

- Tables: 98 in `public`, 9 in `artistepks`, 6 in `catana` (113 total, all RLS-enabled). `public` rows with data: `agent_events` 6681, `rate_limit_buckets` 1561, `visitors` 894, `desk_messages` 427, `desks` 339, `service_runs` 270, `desk_conversations` 191, `desk_items` 99, `profiles` 28, `chat_message_usage` 42, plus a handful of rows in purchases (1), stripe_events (4), epk_packages (5), artist_contracts (5), official_journeys (13), waitlist_leads (3). Counts are Supabase table estimates, not exact. Most `directory_*` tables show 0 rows and `directory_listings` shows 0 rows (UNVERIFIED if stats are stale; `artistepks.directory_contacts` has 34).
- Edge functions: none.
- Migration ledger (`list_migrations`): 122 entries. Versions `001`, `002`, `003`, `015`, `016` plus a 2026-09-23 "consol_*" series (consolidation, seed chunks, verify steps, many duplicate names from retries). The ledger does NOT contain repo versions 004-014b or 017-053 as named versions.
- Repo: 67 files in `supabase/migrations/` (001 to 053, with shared prefixes 009/009b, 014/014b, 019, 020, 021, 022, 023, 025, 026, 027, 030, 037, 044, 052). No `supabase/config.toml`. Also `supabase/website-project-full-schema-2026-09-23.sql`.
- Drift by table (approximate: repo `CREATE TABLE` names vs live `public` table names; regex-based, so treat as indicative):
  - Repo tables absent from live (about 60). Notable groups: rostr runtime (`rostr_runs`, `rostr_run_steps`, `rostr_usage_ledger`, `rostr_workspaces`, `rostr_registered_skills`, `rostr_entitlements`, `rostr_project_memberships`, `rostr_reference_log`; migrations 017/018/023/048), spine data layer (`spine_works`, `spine_releases`, `spine_registrations`, `spine_findings`, etc.; 039/042), stagecraft (`venues`, `venue_bookings`, `venue_blocked_dates`, `stagecraft_waitlist`; 049), royalties (`royalty_runs`, `royalty_ledger`, `royalty_audit_log`, `royalty_checks`; 030/046), referrals/points (`referral_codes`, `referrals`, `points_ledger`; 034), Stripe Connect and services (`connect_accounts`, `service_orders`, `artist_services`; 019/020), `agent_files`, `artist_folders`, `storage_addons`, `user_mcp_servers`, `contract_sends`, `download_purchases`, `agent_proposals`, `label_workspaces`/`roster_members`, `artist_assets`, `artist_release_dates`, `sensitive_*`.
  - Live tables not created by any repo migration (about 50): the legacy-consolidation set (`legacy_*_202601`, `artists`, `contacts`, `epks`, `epk_*`, `crm_*`, `directory_venues/labels/...`, `articles`, `rss_feeds`, `lessons`, `agent_threads`, `agent_messages`, and the `artistepks_*` / `artistepks` and `catana` schema tables). These come from the 2026-09-23 consolidation (migration ledger "consol_*"), not from the numbered repo files.
  - Likely unapplied or partially applied: 017-018, 023 ledger, 030, 034, 039, 042, 045-053 (tables missing). 045 (`rename_teams_to_agents`) is not reflected: live still has `desks`, `desk_*` tables. `049_stagecraft` is confirmed missing (runtime error on `public.venues`). Postgres logs show `relation "public.agent_files" does not exist`, so 044 (`agent_files`) is also unapplied; the in-flight 053 fix commit message says as much. Per AGENTS.md these are Patrick's to apply; this is drift reporting only.
  - Present live and matching repo: 028 credit tables (`credit_wallets`, `credit_ledger`, ...), 025 `user_ai_keys`, 027 `newsletter_subscribers`, 021 `artist_contacts`, 024 `artist_contracts`, 025 `official_*`, 026 `artist_submissions`, 031 `chat_message_usage`/`chat_usage_daily`, 037 `tool_installations`, 043 `chat_attachments`, 047-ish `user_smtp_accounts`/`smtp_send_log`, 050 `agent_projects`. These exist although the ledger does not list them, so they were applied outside `apply_migration` (SQL editor), which is consistent with runbook note about explicit application.
- Postgres error logs (last 24h, aggregate): 19 errors. Top messages: duplicate key on `visitors_visitor_id_key` (3), duplicate key on `buckets_pkey` (3), missing columns `created_at` / `address` (2 each), `invalid input syntax for type uuid: "null"` (2), `operator does not exist: text = uuid` (2), `relation "public.agent_files" does not exist` (1), missing column `artist_name`/`day`/`id` (1 each). No 5xx counted from `edge_logs` in the same query (only `postgres_logs` rows returned).

### Security advisor (`get_advisors` security)
- ERROR: 8 SECURITY DEFINER views in `public` (`directory_listings_public`, `artist_stats`, `directory_contacts`, `campaigns`, `campaign_targets`, `messages`, `knowledge_files`, `subscriptions`). `directory_listings_public` is the intentional anon-facing view per table comment; the other seven are compatibility views over `artistepks`. They run with creator privileges, so RLS of underlying tables is bypassed for callers.
- WARN: 24 functions with mutable `search_path` (e.g. `credits_grant/reserve/settle`, `rostr_claim_run_*`, `ai_*`, `legacy_*`, `bulk_import_artists`); 2 extensions in `public` (`vector`, `postgres_fdw`); `increment_epk_views` and `increment_epk_downloads` are SECURITY DEFINER and callable by `anon` and `authenticated` via `/rest/v1/rpc/`; leaked-password protection disabled.
- INFO: 43 tables with RLS enabled and no policy (deny-all for anon/authenticated; intentional service-role-only pattern for most: `profiles`, `purchases`-adjacent ledgers, `artist_contracts`, `artist_contacts`, `email_sends`, `user_ai_keys`, `credit_*`, etc.). Not a leak, but confirm each is meant to be server-only.

### Performance advisor (`get_advisors` performance)
- WARN `auth_rls_initplan`: 144 policies (114 public, 25 artistepks, 5 catana) re-evaluate `auth.*()` per row; fix by wrapping in `(select auth.uid())`.
- WARN `multiple_permissive_policies`: 116 (114 public, 2 artistepks).
- WARN `duplicate_index`: 2 on `legacy_subscriptions_202601`.
- INFO `unused_index`: 133; `unindexed_foreign_keys`: 27 (22 public, 2 artistepks, 3 catana); `no_primary_key`: 1 (`public.chat_usage_daily`).

## 4. Cloudflare state (contradicts AGENTS.md)

AGENTS.md says nothing in `cloudflare/` is deployed or wired. Observed:
- CONTRADICTED: Worker `artispreneur-agents` is deployed (created 2026-11-30, last modified 2026-12-01) and healthy; `/healthz` reports 58 agents, `configured: true`, `model_provider: vercel`. `cloudflare/DEPLOY.md` says it was deployed 2026-11-30 "with Patrick's approval" and redeploys wait for him, so AGENTS.md is stale (also says 57 agents; repo has 58 agent dirs).
- Wiring: repo code `lib/agents/cf-agents-worker.ts` and `app/api/harness/runs/[runId]/execute/route.ts` reference the Worker; DEPLOY.md says the cutover is "code shipped, off by default". Whether the Vercel env flag is on in production is UNVERIFIED (env var names/values not read; `filter_project_envs` skipped to avoid any value exposure).
- Two more Workers with Artispreneur names exist but are not described by the repo: `artispreneur-agent-runtime` (2026-11-23) and `artispreneur` (2026-10-30). Possible earlier/abandoned deployments. Purpose UNVERIFIED.
- No KV namespaces, no D1 databases. R2 is not enabled (403/10042), so there is no R2 bucket. The repo's Durable Object (SQLite) and Analytics Engine dataset are declared but not enumerable with these tools.

## 5. Drift summary (repo vs live)

1. AGENTS.md "nothing deployed" vs live Worker `artispreneur-agents` running 58 agents (repo doc says 57). Update AGENTS.md.
2. Two undocumented Workers (`artispreneur-agent-runtime`, `artispreneur`) with no wrangler config in repo.
3. About 60 repo tables are not in production; production migration ledger tracks only 001-003, 015, 016 and the 2026-09-23 consolidation, so it cannot prove which numbered files were applied. Concrete production symptoms: `public.venues` missing (stagecraft `/venues` errors, 6 users), `public.agent_files` missing, rename desks to agents (045) not applied.
4. About 50 live tables have no repo migration (legacy consolidation, `artistepks`, `catana` schemas). Repo has the full-schema dump `supabase/website-project-full-schema-2026-09-23.sql` but no migration that reproduces them; rebuilding the DB from `supabase/migrations/` alone would not match production.
5. `vercel.json` cron entries cannot be confirmed as registered live (UNVERIFIED). Repo `maxDuration` overrides present; live function config UNVERIFIED.
6. Six production deploys BLOCKED between September and 2026-11-19, then none until 2026-12-02; the active `main` deploy is current with repo HEAD.
7. Two paused Supabase projects (`epk_builder`, `contract_agent`) are not referenced by the repo (not verified by grep of env names); candidates for decommission after data check.

## 6. Infrastructure as provisioned

```mermaid
flowchart LR
  User([Artists / visitors]) --> DNS[artispreneur.com apex 307 redirect]
  DNS --> WWW[www.artispreneur.com]
  WWW --> VERCEL[Vercel project artispreneur-com<br/>Next.js 14 App Router, iad1<br/>team gptpat]
  CRON[Vercel crons<br/>resend-nudges, comp-report] --> VERCEL
  VERCEL -->|service role + RLS| SB[(Supabase project website<br/>us-east-2, Postgres 17<br/>113 tables, 0 edge functions)]
  VERCEL -->|models| AIGW[Vercel AI Gateway]
  VERCEL -. cutover flag off by default, UNVERIFIED .-> CFW
  CFW[Cloudflare Worker artispreneur-agents<br/>58 agents, healthz OK] --> AIGW
  CFW -.-> DO[Durable Object ArtispreneurAgent<br/>declared in wrangler, UNVERIFIED live]
  CFW -.-> AE[Analytics Engine artispreneur_agent_events<br/>declared, UNVERIFIED live]
  CFW2[Worker artispreneur-agent-runtime<br/>purpose UNVERIFIED]
  CFW3[Worker artispreneur<br/>purpose UNVERIFIED]
  SBX1[(Supabase epk_builder<br/>paused)]
  SBX2[(Supabase contract_agent<br/>paused)]
  REPO[(GitHub diamitani/artispreneur.com main)] -->|git deploy| VERCEL
  REPO -.-> MIG[supabase/migrations 001-053<br/>repo only, partly unapplied]
  MIG -.->|manual apply by Patrick| SB
  REPO -.-> CFSRC[cloudflare/ source, wrangler.jsonc]
  CFSRC -.->|wrangler deploy, manual| CFW
  VERCEL -.-> STRIPE[Stripe, RevenueCat, Resend, Sentry, PostHog, Langfuse<br/>UNVERIFIED not inspected]
  style MIG stroke-dasharray: 5 5
  style CFSRC stroke-dasharray: 5 5
  style DO stroke-dasharray: 5 5
  style AE stroke-dasharray: 5 5
  style STRIPE stroke-dasharray: 5 5
  style CFW2 stroke-dasharray: 5 5
  style CFW3 stroke-dasharray: 5 5
```

Dashed = repo-only, declared-but-unverified, or purpose unknown.
