-- Artispreneur.com v1 scaffold — initial schema
-- Run against the Supabase `artispreneur` database (service_role).
--
-- Access tiers (Patrick's gating model):
--   Public (anon)     -> SELECT on directory_listings_public only (contacts hidden)
--   Signed-in         -> SELECT on directory_listings incl. contacts (account-creation incentive)
--   Paid (Stripe)     -> bulk CSV export — enforced at the API layer, NOT the DB
--
-- The public view runs as its owner (security_invoker=false, the default), so it is
-- NOT blocked by the table's RLS policies — anon reaches it through the grant,
-- never the table.

-- ============================================================================
-- Extensions
-- ============================================================================
create extension if not exists "pgcrypto";  -- gen_random_uuid()

-- ============================================================================
-- 1. catalog_tracks — artist's music source of truth (Catana backend)
-- ============================================================================
create table if not exists catalog_tracks (
  id          uuid        primary key default gen_random_uuid(),
  user_id     text        not null,                      -- Supabase Auth uid (v1.1); opaque string until then
  title       text        not null,
  isrc        text,
  status      text        not null default 'draft',       -- draft | released | archived
  metadata    jsonb       not null default '{}'::jsonb,  -- splits, credits, artwork, lyrics, release_status
  created_at  timestamptz not null default now()
);
comment on table catalog_tracks is 'Artist music catalog — source of truth every service reads from.';

create index if not exists catalog_tracks_user_id_idx on catalog_tracks (user_id);

-- ============================================================================
-- 2. courses — Academy course catalog (seeded from seed-courses.json)
-- ============================================================================
create table if not exists courses (
  slug         text        primary key,
  title        text        not null,
  category     text        not null,
  level        text,
  excerpt      text,
  video_url    text,
  duration_min int,
  tags         text[]      not null default '{}',
  modules      jsonb       not null default '[]'::jsonb  -- [{position, title, video_url, ...}]
);
comment on table courses is 'Academy courses. Anon-readable: marketing surface.';

create index if not exists courses_category_idx on courses (category);

-- ============================================================================
-- 3. course_progress — per-user checklist state on courses
-- ============================================================================
create table if not exists course_progress (
  id            uuid        primary key default gen_random_uuid(),
  user_id       text        not null,
  course_slug   text        not null references courses (slug) on delete cascade,
  checked_items text[]      not null default '{}',
  saved         boolean     not null default false,
  completed_at  timestamptz,
  updated_at    timestamptz not null default now(),
  unique (user_id, course_slug)
);
comment on table course_progress is 'Per-user Academy checklist state. Anonymous progress lives in localStorage; syncs here on signup.';

create index if not exists course_progress_user_id_idx on course_progress (user_id);

-- ============================================================================
-- 4. directory_listings — the Rolodex (blogs, radio, playlists, venues, ...)
-- ============================================================================
create table if not exists directory_listings (
  id                uuid        primary key default gen_random_uuid(),
  name              text        not null,
  category          text        not null,
  city              text,
  state             text,
  genre             text[]      not null default '{}',
  url               text,
  contact_email     text,
  contact_phone     text,
  description       text,
  verified          boolean     not null default false,   -- manual curator flag; see verification_status for machine checks
  source            text,                                  -- which ingest vein produced the row
  -- Machine verification fields (maintained by scripts/verify-directory.py):
  verification_status text    not null default 'unchecked'
                            check (verification_status in ('valid','invalid','unchecked','bounced')),
  last_verified_at  timestamptz,
  bounce_count      int       not null default 0,
  created_at        timestamptz not null default now()
);
comment on table directory_listings is 'The Rolodex. Contacts are gated: anon sees directory_listings_public (no contacts).';
comment on column directory_listings.verification_status is 'Machine verification outcome from scripts/verify-directory.py: valid | invalid | unchecked | bounced.';
comment on column directory_listings.last_verified_at is 'When the row was last machine-verified (scripts/verify-directory.py).';
comment on column directory_listings.bounce_count is 'Hard-failure count from verification passes (MX/host/URL dead).';

create index if not exists directory_listings_category_state_idx on directory_listings (category, state);
create index if not exists directory_listings_contact_email_idx on directory_listings (contact_email);
create index if not exists directory_listings_verification_status_idx on directory_listings (verification_status);

-- ============================================================================
-- 5. directory_listings_public — anon surface: every column EXCEPT contacts
-- ============================================================================
create or replace view directory_listings_public as
select
  id,
  name,
  category,
  city,
  state,
  genre,
  url,
  description,
  verified,
  source,
  verification_status,
  last_verified_at,
  bounce_count,
  created_at
from directory_listings;
comment on view directory_listings_public is 'Public browse/search surface — same as directory_listings but WITHOUT contact_email / contact_phone (Patrick''s access-tier decision).';

-- ============================================================================
-- 6. directory_lists — user-curated lists of listings (saved outreach targets)
-- ============================================================================
create table if not exists directory_lists (
  id          uuid        primary key default gen_random_uuid(),
  user_id     text        not null,
  name        text        not null,
  listing_ids uuid[]      not null default '{}',
  created_at  timestamptz not null default now()
);
comment on table directory_lists is 'User-curated outreach lists (references into directory_listings).';

create index if not exists directory_lists_user_id_idx on directory_lists (user_id);

-- ============================================================================
-- 7. service_runs — agent/service execution log (Rostr-backed services)
-- ============================================================================
create table if not exists service_runs (
  id         uuid        primary key default gen_random_uuid(),
  user_id    text,
  service    text        not null,                      -- service slug
  input      jsonb       not null default '{}'::jsonb,
  output     jsonb       not null default '{}'::jsonb,
  status     text        not null default 'complete',   -- complete | failed | running
  created_at timestamptz not null default now()
);
comment on table service_runs is 'Log of agent/service executions (Rostr /api/v1/run).';

create index if not exists service_runs_user_id_idx on service_runs (user_id);

-- ============================================================================
-- 8. visitors — anonymous pre-signup tracking
-- ============================================================================
create table if not exists visitors (
  id         uuid        primary key default gen_random_uuid(),
  visitor_id text        not null unique,
  first_seen timestamptz not null default now(),
  last_seen  timestamptz not null default now(),
  meta       jsonb       not null default '{}'::jsonb
);
comment on table visitors is 'Anonymous visitors (visitor_id cookie), tracked from day one; progress syncs on signup.';

-- ============================================================================
-- Row-Level Security
-- ============================================================================
-- RLS is ON, but v1 ships with permissive placeholder policies because Supabase
-- Auth (magic link) is not wired yet. The service_role key bypasses RLS for all
-- writes, so server routes work today; the anon key is granted ONLY the public
-- view + courses (marketing surface).
--
-- TODO (v1.1, when Supabase Auth is wired): replace the permissive policies
-- below with real ones, e.g.:
--   create policy "users own their progress"
--     on course_progress for all using (auth.uid()::text = user_id);
--   create policy "signed-in read listings"
--     on directory_listings for select to authenticated using (true);

alter table catalog_tracks      enable row level security;
alter table courses             enable row level security;
alter table course_progress     enable row level security;
alter table directory_listings  enable row level security;
alter table directory_lists     enable row level security;
alter table service_runs        enable row level security;
alter table visitors            enable row level security;

-- Permissive-for-now placeholders (replace with real user-scoped policies on Auth wiring):
create policy "v1 placeholder: allow all" on catalog_tracks      for all using (true) with check (true);
create policy "v1 placeholder: allow all" on course_progress     for all using (true) with check (true);
create policy "v1 placeholder: allow all" on directory_listings  for all using (true) with check (true);
create policy "v1 placeholder: allow all" on directory_lists     for all using (true) with check (true);
create policy "v1 placeholder: allow all" on service_runs        for all using (true) with check (true);
create policy "v1 placeholder: allow all" on visitors            for all using (true) with check (true);

-- ============================================================================
-- Grants: anon gets the public view + courses; nothing else yet.
-- ============================================================================
grant select on directory_listings_public to anon, authenticated;
grant select on courses to anon, authenticated;

-- Explicitly lock anon out of the full listings table (belt + suspenders):
revoke all on directory_listings from anon;
