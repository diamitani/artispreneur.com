-- 029: Paid agent and skill downloads (lib/downloads). One row per Stripe
-- checkout session; the webhook inserts it, the download route reads it.
-- Service-role access only. Idempotent: safe to re-apply.

create table if not exists public.download_purchases (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  sku text not null check (char_length(sku) between 3 and 120),
  stripe_session_id text not null unique,
  amount_cents int not null check (amount_cents >= 0),
  email_sent_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists download_purchases_user on public.download_purchases (user_id, sku);

alter table public.download_purchases enable row level security;
revoke all on public.download_purchases from public, anon, authenticated;
grant all on public.download_purchases to service_role;
