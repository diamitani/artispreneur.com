-- 008_subscription_tiers.sql — Multi-tier subscriptions (Phase 2 pricing realignment)
--
-- Replaces the single-tier `profiles.is_pro` boolean with a tier enum:
--   'free' | 'all_access' | 'label'
-- plus `subscription_seats` for the Label tier's per-artist-seat billing
-- ($99/mo per seat; Stripe subscription quantity = seat count).
--
-- Backfill: existing is_pro = true rows map to 'all_access' (the closest
-- equivalent of the old single paid tier; Label seats were never tracked).
-- `is_pro` is left in place untouched for safety; all new code reads `tier`.
--
-- Run in the Supabase SQL editor (service role) or via psql. Idempotent.

alter table public.profiles
  add column if not exists tier text not null default 'free'
  check (tier in ('free', 'all_access', 'label'));

alter table public.profiles
  add column if not exists subscription_seats int not null default 1
  check (subscription_seats >= 1);

update public.profiles
  set tier = 'all_access'
  where is_pro = true and tier = 'free';

create index if not exists profiles_tier_idx on public.profiles (tier);

comment on column public.profiles.tier is
  'Subscription tier: free | all_access ($9.99/mo) | label ($99/mo per artist seat). Source of truth for entitlements; written by the Stripe webhook.';
comment on column public.profiles.subscription_seats is
  'Label-tier artist seat count; synced to the Stripe subscription quantity on every roster change.';
