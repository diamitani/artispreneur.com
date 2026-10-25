-- 032: Free-pool routing support, multi-provider BYOK, agent events, email dedupe.
--
-- Context: the free plan moves OFF the paid Vercel AI Gateway. Free users get
-- 20 answered messages/day (lib/agent/usage.ts FREE_DAILY_MESSAGES) served by
-- free models only (Gemini free pool / OpenRouter :free models / the artist's
-- own key). Signed-in message counting stays on migration 031's
-- chat_message_usage + chat_reserve_message RPC (already in production);
-- chat_usage_daily below backs the anonymous 3-message trial and reporting.
--
-- All tables: RLS enabled, service-role only (same pattern as 025/031).
-- Idempotent: safe to re-apply. Production applies this by hand (Patrick).

-- ---------------------------------------------------------------------------
-- Multi-provider BYOK: one key per (user, provider). Keys are AES-256-GCM
-- ciphertext only (lib/ai/key-crypto.ts); plaintext never touches the DB.
-- Coexists with migration 025's single-key user_ai_keys (legacy google /
-- openai / xai), which chat still honours as a fallback.
-- ---------------------------------------------------------------------------
create table if not exists public.user_api_keys (
  user_id     uuid        not null references auth.users(id) on delete cascade,
  provider    text        not null check (provider in
                ('gemini','openrouter','openai','groq','together','mistral','ollama')),
  encrypted_key text      not null,
  key_last4   text        not null,
  base_url    text,
  model       text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  primary key (user_id, provider)
);
alter table public.user_api_keys enable row level security;
revoke all on public.user_api_keys from public, anon, authenticated;
grant select, insert, update, delete on public.user_api_keys to service_role;

-- ---------------------------------------------------------------------------
-- Daily chat usage for anonymous trial + reporting mirror.
-- Signed-in quota enforcement remains chat_message_usage (031).
-- ---------------------------------------------------------------------------
create table if not exists public.chat_usage_daily (
  user_id       uuid references auth.users(id) on delete cascade,
  anon_id       text,
  usage_date    date        not null,
  messages_used int         not null default 0 check (messages_used >= 0),
  byok_messages int         not null default 0 check (byok_messages >= 0),
  updated_at    timestamptz not null default now(),
  constraint chat_usage_daily_owner check (user_id is not null or anon_id is not null)
);
create unique index if not exists chat_usage_daily_user_day
  on public.chat_usage_daily (user_id, usage_date) where user_id is not null;
-- NOT partial: PostgREST upsert on_conflict=(anon_id,usage_date) cannot infer
-- a partial unique index, so a partial index here breaks the anonymous trial
-- (42P10) and fails the trial closed. NULL anon_id rows (signed-in usage) are
-- still permitted because NULLs are distinct in a unique index.
create unique index if not exists chat_usage_daily_anon_day
  on public.chat_usage_daily (anon_id, usage_date);
alter table public.chat_usage_daily enable row level security;
revoke all on public.chat_usage_daily from public, anon, authenticated;
grant select, insert, update, delete on public.chat_usage_daily to service_role;

-- ---------------------------------------------------------------------------
-- Behaviour events (proactive-agent nudges, pageviews, funnel steps).
-- No PII in meta: the API strips email-shaped keys/values before insert.
-- ---------------------------------------------------------------------------
create table if not exists public.agent_events (
  id         uuid        primary key default gen_random_uuid(),
  user_id    uuid        references auth.users(id) on delete set null,
  anon_id    text,
  type       text        not null,
  page       text,
  meta       jsonb       not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists agent_events_type_created_idx
  on public.agent_events (type, created_at desc);
create index if not exists agent_events_user_created_idx
  on public.agent_events (user_id, created_at desc);
alter table public.agent_events enable row level security;
revoke all on public.agent_events from public, anon, authenticated;
grant select, insert on public.agent_events to service_role;

-- ---------------------------------------------------------------------------
-- Resend campaign dedupe: one row per send; 7-day per-campaign cooldown is
-- enforced in code against (user_id, campaign, sent_at).
-- ---------------------------------------------------------------------------
create table if not exists public.email_sends (
  id         uuid        primary key default gen_random_uuid(),
  user_id    uuid        not null references auth.users(id) on delete cascade,
  campaign   text        not null,
  sent_at    timestamptz not null default now(),
  provider_id text
);
create index if not exists email_sends_user_campaign_idx
  on public.email_sends (user_id, campaign, sent_at desc);
alter table public.email_sends enable row level security;
revoke all on public.email_sends from public, anon, authenticated;
grant select, insert on public.email_sends to service_role;
