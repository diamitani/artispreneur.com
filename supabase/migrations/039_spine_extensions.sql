-- 039_spine_extensions.sql
-- WS9-A: works/contributors bridge over catalog_tracks/catalog_splits,
-- split version snapshots, and the artist type model on profiles.
-- UNAPPLIED (Patrick applies by hand). Additive, idempotent.
-- Service-role posture mirroring 030/032 for new tables.
--
-- Type model per ARTIST-TYPE-DESIGN.md Section 1.3 (supersedes the
-- earlier WS9 note; renamed before application, so no data migration):
-- - artist_kind: musician | comedian | actor | other_creator.
-- - music_subtypes: ORDERED text array, first element is primary.
--   Values: recording_artist | dj | producer | performing_artist |
--   session_artist | songwriter. Valid only when kind is musician.
-- - also_kinds: additional kinds the person actively works in.
-- - operator_role: self | manager | label. An OVERLAY over artist
--   accounts (the roster layer), never a separate account type.
-- - type_source: self_selected | quiz | imported | inferred_confirmed,
--   plus type_confidence 0 to 1: how the type was set, auditable.
-- - type_history: append-only jsonb list of type changes with source.
-- Points, referral, billing and contracts are per ACCOUNT, never per
-- type: no type column appears on any money table.

alter table public.profiles add column if not exists artist_kind text not null default 'musician'
  check (artist_kind in ('musician','comedian','actor','other_creator'));
alter table public.profiles add column if not exists music_subtypes text[] not null default '{}';
alter table public.profiles add column if not exists also_kinds text[] not null default '{}';
alter table public.profiles add column if not exists operator_role text not null default 'self'
  check (operator_role in ('self','manager','label'));
alter table public.profiles add column if not exists type_source text not null default 'self_selected'
  check (type_source in ('self_selected','quiz','imported','inferred_confirmed'));
alter table public.profiles add column if not exists type_confidence numeric(3,2) not null default 1.0
  check (type_confidence >= 0 and type_confidence <= 1);
alter table public.profiles add column if not exists type_set_at timestamptz;
alter table public.profiles add column if not exists type_history jsonb not null default '[]'::jsonb;

alter table public.catalog_tracks add column if not exists iswc text;
alter table public.catalog_tracks add column if not exists upc text;

create table if not exists public.spine_works (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  title text not null check (length(title) between 1 and 200),
  iswc text,
  -- Typed catalogue object (design 1.3): track | set | edit | beat |
  -- session | work, so non-track work lives beside tracks in one table.
  work_type text not null default 'track',
  normalized_title text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, normalized_title)
);
create index if not exists spine_works_user_idx on public.spine_works (user_id);

create table if not exists public.spine_contributors (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  legal_name text not null check (length(legal_name) between 1 and 200),
  normalized_name text not null,
  pro_affiliation text,
  ipi text,
  payout_ref text,
  created_at timestamptz not null default now(),
  unique (user_id, normalized_name)
);

create table if not exists public.spine_work_contributors (
  work_id uuid not null references public.spine_works(id) on delete cascade,
  contributor_id uuid not null references public.spine_contributors(id) on delete cascade,
  role text not null default 'songwriter',
  publishing_percentage numeric(5,2) not null default 0,
  primary key (work_id, contributor_id, role)
);

create table if not exists public.spine_recording_contributors (
  track_id uuid not null references public.catalog_tracks(id) on delete cascade,
  contributor_id uuid not null references public.spine_contributors(id) on delete cascade,
  role text not null default 'featured_artist',
  master_percentage numeric(5,2) not null default 0,
  primary key (track_id, contributor_id, role)
);

create table if not exists public.spine_split_versions (
  id bigint generated always as identity primary key,
  user_id text not null,
  track_id uuid references public.catalog_tracks(id) on delete set null,
  work_key text not null,
  snapshot jsonb not null,
  writer_run_id text,
  created_at timestamptz not null default now()
);
create index if not exists spine_split_versions_track_idx on public.spine_split_versions (track_id, created_at desc);

alter table public.spine_works enable row level security;
alter table public.spine_contributors enable row level security;
alter table public.spine_work_contributors enable row level security;
alter table public.spine_recording_contributors enable row level security;
alter table public.spine_split_versions enable row level security;
revoke all on public.spine_works, public.spine_contributors, public.spine_work_contributors, public.spine_recording_contributors, public.spine_split_versions from public, anon, authenticated;
grant all on public.spine_works, public.spine_contributors, public.spine_work_contributors, public.spine_recording_contributors, public.spine_split_versions to service_role;

comment on table public.spine_works is 'WS9 compositions, distinct from recordings in catalog_tracks. Service role only.';
comment on table public.spine_split_versions is 'WS9 append-only split snapshots. Monitor audit trail is history, not overwrite. Service role only.';
