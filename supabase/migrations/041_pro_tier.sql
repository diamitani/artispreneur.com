-- 041_pro_tier.sql — Pricing ladder 2026-10-28: add the Pro tier to
-- profiles.tier. UNAPPLIED. Production applies this by hand (Patrick),
-- like 034/039/040. Do NOT apply from app code or CI.
--
-- Why: 008 constrained profiles.tier to ('free', 'all_access', 'label').
-- The Stripe webhook (lib/stripe-tiers.ts) now resolves a Pro
-- subscription to tier 'pro'; without this migration that write fails
-- the CHECK constraint and a paying Pro subscriber keeps no tier.
-- Pro is $200/mo billed monthly, between All-Access ($20/mo) and Label
-- ($25/seat/mo). No backfill: no Pro subscribers can exist yet, since
-- the Pro Stripe price does not exist yet (Patrick's tap).
--
-- Idempotent: drops any existing tier CHECK constraint, then adds the
-- four-value constraint. Safe to re-run.
--
-- Drop strategy (two layers, either suffices alone):
--  1. By name: the 008 constraint was inline, so Postgres auto-named it
--     profiles_tier_check in the normal case. Drop it if present.
--  2. By definition: in case production named it differently, drop any
--     CHECK on profiles whose deparsed definition mentions tier. Note
--     Postgres deparses CHECK (tier IN (...)) as tier = ANY (ARRAY[...]),
--     so the pattern must match the ANY form, not the IN form; the IN
--     pattern is kept as a belt-and-braces fallback.
-- Before applying, verify on production with:
--   select conname, pg_get_constraintdef(oid) from pg_constraint
--   where conrelid = 'public.profiles'::regclass and contype = 'c';
-- and confirm exactly one tier constraint remains afterwards.

alter table public.profiles drop constraint if exists profiles_tier_check;

do $$
declare
  c record;
begin
  for c in
    select conname
    from pg_constraint
    where conrelid = 'public.profiles'::regclass
      and contype = 'c'
      and (pg_get_constraintdef(oid) ilike '%tier = any%'
        or pg_get_constraintdef(oid) ilike '%tier in%')
  loop
    execute format('alter table public.profiles drop constraint %I', c.conname);
  end loop;
end $$;

alter table public.profiles
  add constraint profiles_tier_check
  check (tier in ('free', 'all_access', 'pro', 'label'));

comment on column public.profiles.tier is
  'Subscription tier: free ($0) | all_access ($20/mo) | pro ($200/mo) | label ($25/mo per artist seat). Source of truth for entitlements; written by the Stripe webhook.';
