-- 038_releases_ledger.sql
-- WS9-A/D: releases entity and append-only royalty ledger.
-- UNAPPLIED (Patrick applies by hand). Additive, idempotent.
-- Ledger shape mirrors credit_ledger (028): append-only, idempotent ref.
-- Service-role posture mirroring 030/032.

create table if not exists public.spine_releases (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  title text not null check (length(title) between 1 and 200),
  upc text,
  status text not null default 'vaulted' check (status in ('vaulted','scheduled','live','archived')),
  release_date date,
  territories text[] not null default '{}',
  distributor text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists spine_releases_user_idx on public.spine_releases (user_id, release_date desc nulls last);

create table if not exists public.spine_release_tracks (
  release_id uuid not null references public.spine_releases(id) on delete cascade,
  track_id uuid not null references public.catalog_tracks(id) on delete cascade,
  primary key (release_id, track_id)
);

create table if not exists public.royalty_ledger (
  id bigint generated always as identity primary key,
  user_id text not null,
  track_id uuid references public.catalog_tracks(id) on delete set null,
  contributor_key text,
  source text not null,
  period_start date,
  period_end date,
  gross_usd numeric(12,2) not null default 0,
  share_usd numeric(12,2) not null default 0,
  currency text not null default 'USD',
  statement_ref text,
  ref text not null,
  created_at timestamptz not null default now(),
  unique (user_id, ref)
);
create index if not exists royalty_ledger_user_idx on public.royalty_ledger (user_id, created_at desc);

alter table public.spine_releases enable row level security;
alter table public.spine_release_tracks enable row level security;
alter table public.royalty_ledger enable row level security;
revoke all on public.spine_releases, public.spine_release_tracks, public.royalty_ledger from public, anon, authenticated;
grant all on public.spine_releases, public.spine_release_tracks, public.royalty_ledger to service_role;

comment on table public.royalty_ledger is 'WS9 append-only royalty ledger. Totals are always sums of rows. Service role only.';
