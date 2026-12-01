-- 052: Purchased storage add-ons + account-wide storage quota.
--
-- One row per Stripe storage add-on subscription (kind = 'storage_addon').
-- Written only by /api/billing/webhook (service role). An add-on's bytes count
-- toward the artist's limit while its status is active, trialing or past_due
-- (lib/storage/plans.ts → addonStatusIsActive). Plan storage itself comes from
-- profiles.tier (lib/storage/plans.ts → STORAGE_TIER_LIMITS);
-- profiles.storage_limit_bytes is now only an admin override that counts
-- when it is larger than the plan's allowance.
--
-- No bucket changes: EPK PDF exports save into the existing agent-files
-- bucket (agent_files.source 'epk_pdf' already exists in 044), and uploads
-- keep using chat-uploads (043).
--
-- Access model matches 024 / 043 / 044: RLS on, NO policies, grants revoked
-- from anon and authenticated; only server routes (service role) touch it.
-- Purely additive and idempotent. Run once in the Supabase SQL editor
-- (Patrick applies production migrations).

create table if not exists public.storage_addons (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  addon_id text not null check (addon_id in ('storage-100gb', 'storage-500gb', 'storage-1tb')),
  bytes bigint not null check (bytes > 0),
  stripe_subscription_id text not null unique,
  stripe_checkout_session_id text,
  stripe_customer_id text,
  status text not null default 'active',
  current_period_end timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists storage_addons_user_idx
  on public.storage_addons (user_id, status);

alter table public.storage_addons enable row level security;
revoke all on public.storage_addons from anon, authenticated;

comment on table public.storage_addons is
  'Storage add-on subscriptions (Stripe). Server-only; written by the billing webhook, read by lib/catana/storage.ts.';

-- Faster per-user usage sums for the quota (chat uploads and generated files).
create index if not exists chat_attachments_user_status_idx
  on public.chat_attachments (user_id, status);
