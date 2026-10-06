-- 019_stripe_connect.sql — Stripe Connect V2 Accounts & Subscription Mapping
--
-- Tables:
--   connect_accounts — Links platform users to their Stripe V2 Connected Account ID (acct_...)
--                      and tracks their creator subscription state.
--
-- Note: Per Stripe Connect V2 guidelines, account onboarding status is queried live
-- from Stripe's Accounts API, while this table stores the persistent identity mapping.

create table if not exists public.connect_accounts (
  id                      uuid        primary key default gen_random_uuid(),
  user_id                 text        not null,   -- matches profiles.user_id
  stripe_account_id       text        not null unique, -- acct_...
  display_name            text,
  contact_email           text,
  country                 text        not null default 'us',
  subscription_status     text        not null default 'inactive', -- active, past_due, canceled, trialing
  subscription_price_id   text,
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now()
);

create index if not exists connect_accounts_user_id_idx on public.connect_accounts (user_id);
create index if not exists connect_accounts_stripe_account_id_idx on public.connect_accounts (stripe_account_id);

alter table public.connect_accounts enable row level security;

-- Users can view their own connected accounts
drop policy if exists connect_accounts_read_own on public.connect_accounts;
create policy connect_accounts_read_own
  on public.connect_accounts for select
  using (auth.uid()::text = user_id);

-- Service role has full access
drop policy if exists connect_accounts_service_role on public.connect_accounts;
create policy connect_accounts_service_role
  on public.connect_accounts for all
  using (true)
  with check (true);

comment on table public.connect_accounts is 'Mapping between Artispreneur platform users and Stripe Connect V2 Accounts.';
