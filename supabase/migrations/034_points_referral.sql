-- 034: Points + referral (WS4b network-effect engines). UNAPPLIED.
-- Production applies this by hand (Patrick), like 028/032.
--
-- Points: 1 point = 1 cent of discount on All-Access annual ($96.45,
-- 9645 cents), capped at 50 percent off, floor 4823 cents. Earned once
-- per completed artist profile action (see lib/points.ts POINT_ACTIONS,
-- defined from artist_listings + profiles.intake fields). Balance is
-- always the sum of points_ledger deltas; there is no mutable counter.
--
-- Referral: a personal /ref/CODE link sets a first touch cookie; the
-- referrer is stored on the referrals row (first stored referrer wins)
-- and earns 20 percent of the amount actually paid as account credit in
-- referral_earnings. Refunds and lost disputes reverse the earning.
-- No cash payout: earnings are a credit balance only.
--
-- User ids are text to match profiles.user_id and
-- artist_listings.owner_user_id (both text in 002/022), not uuid.
--
-- Service-role access only, mirroring 028/032: RLS enabled, all grants
-- revoked from public/anon/authenticated. Idempotent: safe to re-apply.

create table if not exists public.points_ledger (
  id         bigint generated always as identity primary key,
  user_id    text not null,
  delta      integer not null,
  reason     text not null check (reason in ('earn','redeem','redeem_reversal','redeem_reserve','redeem_reserve_release')),
  action     text,
  ref        text,
  created_at timestamptz not null default now()
);
create index if not exists points_ledger_user_recent on public.points_ledger (user_id, created_at desc);
-- Completing the same profile action twice earns once.
create unique index if not exists points_ledger_earn_once
  on public.points_ledger (user_id, action) where reason = 'earn' and action is not null;
-- A checkout session can redeem once, and a redemption can reverse once.
-- A points reservation (coordinator fix: concurrent checkouts must not
-- double-spend one balance) can be placed once and released once per
-- reservation id.
create unique index if not exists points_ledger_ref_once
  on public.points_ledger (reason, ref) where reason in ('redeem','redeem_reversal','redeem_reserve','redeem_reserve_release') and ref is not null;

create table if not exists public.referral_codes (
  user_id    text primary key,
  code       text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.referrals (
  id               uuid primary key default gen_random_uuid(),
  referrer_user_id text not null,
  referred_user_id text not null unique,  -- first stored referrer wins
  referral_code    text not null,
  source           text not null default 'link',
  created_at       timestamptz not null default now(),
  constraint referrals_no_self check (referrer_user_id <> referred_user_id)
);
create index if not exists referrals_referrer_idx on public.referrals (referrer_user_id, created_at desc);

create table if not exists public.referral_earnings (
  id               bigint generated always as identity primary key,
  referrer_user_id text not null,
  referred_user_id text not null,
  delta_cents      integer not null,
  reason           text not null check (reason in ('earn','reversal')),
  ref              text not null,  -- Stripe checkout session id
  payment_intent   text,           -- looked up by refund / dispute webhooks
  status           text not null default 'available' check (status in ('available','reversed')),
  created_at       timestamptz not null default now(),
  constraint referral_earnings_no_self check (referrer_user_id <> referred_user_id)
);
create index if not exists referral_earnings_referrer_recent on public.referral_earnings (referrer_user_id, created_at desc);
create index if not exists referral_earnings_payment_intent on public.referral_earnings (payment_intent) where payment_intent is not null;
-- One earn and at most one reversal per checkout session.
create unique index if not exists referral_earnings_ref_once
  on public.referral_earnings (reason, ref);

-- Signup-time referrer stamp on the profile row (the signup trigger in
-- 002 creates the row; app code stamps these columns fail gracefully
-- when attribution is first observed for the user).
alter table public.profiles add column if not exists referred_by_user_id text;
alter table public.profiles add column if not exists referral_code text;

alter table public.points_ledger enable row level security;
alter table public.referral_codes enable row level security;
alter table public.referrals enable row level security;
alter table public.referral_earnings enable row level security;
revoke all on public.points_ledger, public.referral_codes, public.referrals, public.referral_earnings from public, anon, authenticated;
grant all on public.points_ledger, public.referral_codes, public.referrals, public.referral_earnings to service_role;
