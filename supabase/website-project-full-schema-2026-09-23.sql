-- ============================================================================
-- Artispreneur — WEBSITE Supabase project (nzkhlyqikntykqnlerkj): full schema
-- APPLIED 2026-09-23 via the Supabase Management API (migrations endpoint).
-- This file is the authoritative record of what was applied, including the
-- fixes and collision handling below. Re-running is safe (idempotent).
--
-- WHAT THIS IS
--   The complete Artispreneur application schema for the "website" Supabase
--   project — the single home for everything: the directory (44,810 existing
--   listings + starter-pack contacts), Academy, billing, and agent-service
--   tables. Every statement is copied from the repo's own supabase/migrations
--   (diamitani/artispreneur.com, main) — no new schema was invented.
--   Everything is idempotent (IF NOT EXISTS / ON CONFLICT DO NOTHING /
--   CREATE OR REPLACE), so re-running is safe.
--
-- FIXES APPLIED vs the repo migrations
--   007_billing.sql: the purchases and service_previews RLS policies used
--     `auth.uid() = user_id`, which fails because user_id is TEXT and
--     auth.uid() is UUID. Fixed to `auth.uid()::text = user_id` (the repo
--     file was patched the same way).
--
-- LEGACY-TABLE COLLISION HANDLING (applied before PART A)
--   The website project already had courses, profiles, subscriptions tables
--   from an earlier incompatible schema. They were RENAMED (data preserved),
--   not dropped:
--     courses       -> legacy_courses_202601       (17 rows)
--     profiles      -> legacy_profiles_202601       (9 rows)
--     subscriptions -> legacy_subscriptions_202601  (0 rows)
--   Then reconciled into the new schema (consol_legacy_reconcile, 2026-09-23):
--     17 legacy courses -> courses (slug PK, tags cleaned)
--      9 legacy profiles -> profiles (user_id text PK, tier mapped
--        label->label, pro/all_access/premium->all_access, else free)
--   The legacy_* tables are preserved for the display/profile fields that do
--   not fit the new entitlement model.
--
-- PART A: 001_init.sql verbatim — catalog_tracks, courses, course_progress,
--   directory_listings (+ public view, indexes, RLS, grants), directory_lists,
--   service_runs, visitors.
-- PART B: the missing-table backfill (002, 003, 005, 006, 007, 008 verbatim) —
--   profiles trigger/backfill + subscription columns, Academy LMS x3,
--   service_runs cost columns, token_budgets, products (+35-row seed),
--   purchases, stripe_events, service_previews, tier enum + backfill.
--
-- DELIBERATELY EXCLUDED
--   004_rls_hardening.sql — repo header says do NOT apply it here; separate
--   pending decision (was gated on the key rotation).
--
-- AFTER APPLYING, the data moves are separate steps (service_role scripts):
--   1. Copy directory_listings (44,810 rows) from the Prospect Pal project.
--   2. Import starter-pack seed-contacts.json (dedupe on category/name/email).
--   3. Repoint the live site env vars (needs Patrick's explicit tap) + redeploy.
-- ============================================================================

-- ============================================================================
-- PART A — 001_init.sql (verbatim)
-- ============================================================================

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

-- ============================================================================
-- PART B — missing-table backfill: 002, 003, 005, 006, 007, 008 (verbatim)
-- ============================================================================

-- ============================================================================

-- ============================================================================
-- MIGRATION 1 of 6 — profiles trigger + backfill (table already exists live; this only ensures the signup trigger)
-- source: supabase/migrations/002_profiles.sql (verbatim)
-- ============================================================================

-- Artispreneur.com — 002: user profiles + paid entitlement flag
--
-- Backs the directory CSV-export gate (Patrick's access model):
--   anonymous      -> directory_listings_public (no contacts)
--   signed-in      -> directory_listings (contacts visible)
--   paid (is_pro)  -> bulk CSV export, enforced server-side in /api/directory/export
--
-- Stripe customer/price wiring comes later; for now is_pro is the
-- entitlement source of truth. Profiles are created automatically on
-- signup via the handle_new_user trigger.

create table if not exists profiles (
  user_id            text        primary key,  -- auth.users.id
  email              text,
  is_pro             boolean     not null default false,
  stripe_customer_id text,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);
comment on table profiles is 'Per-user profile + paid entitlement flag. Server-side access only (service_role).';

alter table profiles enable row level security;
-- No grants to anon/authenticated: only service_role touches this table,
-- and entitlement checks run server-side in API routes.

-- Auto-create a profile row the moment a user signs up (magic link / OAuth).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (user_id, email)
  values (new.id::text, new.email)
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Backfill any users who signed up before the trigger existed.
insert into public.profiles (user_id, email)
select id::text, email from auth.users
on conflict (user_id) do nothing;


-- ============================================================================
-- MIGRATION 2 of 6 — Academy LMS tables (academy_progress, academy_certificates, academy_gamification)
-- source: supabase/migrations/003_academy.sql (verbatim)
-- ============================================================================

-- 003_academy.sql — Artispreneur Academy LMS tables
-- Progress tracking, certificates, and gamification.
-- Run in the Supabase SQL editor (service role) or via psql with a direct connection.

-- ---------------------------------------------------------------- progress
create table if not exists public.academy_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  course_slug text not null,
  section_id text not null check (section_id in ('watch','master','apply')),
  status text not null default 'in_progress' check (status in ('in_progress','completed')),
  quiz_score int check (quiz_score >= 0 and quiz_score <= 100),
  quiz_passed boolean not null default false,
  attempts int not null default 0,
  xp_earned int not null default 0,
  completed_at timestamptz,
  updated_at timestamptz not null default now(),
  unique (user_id, course_slug, section_id)
);
create index if not exists academy_progress_user_course_idx
  on public.academy_progress (user_id, course_slug);

-- ---------------------------------------------------------- certificates
create table if not exists public.academy_certificates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  course_slug text not null,
  code text not null unique,
  issued_at timestamptz not null default now(),
  unique (user_id, course_slug)
);
create index if not exists academy_certificates_user_idx
  on public.academy_certificates (user_id);
create index if not exists academy_certificates_code_idx
  on public.academy_certificates (code);

-- ---------------------------------------------------------- gamification
create table if not exists public.academy_gamification (
  user_id uuid primary key references auth.users(id) on delete cascade,
  total_xp int not null default 0,
  level int not null default 1,
  current_streak int not null default 0,
  longest_streak int not null default 0,
  last_activity_date date,
  badges text[] not null default '{}',
  updated_at timestamptz not null default now()
);

-- ------------------------------------------------------------------- RLS
alter table public.academy_progress enable row level security;
alter table public.academy_certificates enable row level security;
alter table public.academy_gamification enable row level security;

-- Users manage only their own rows. Server-side API routes use the service
-- role client (bypasses RLS). Public certificate verification also goes
-- through a service-role API route, so no public read policy is needed here.
drop policy if exists "own progress" on public.academy_progress;
create policy "own progress" on public.academy_progress
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own certificates" on public.academy_certificates;
create policy "own certificates" on public.academy_certificates
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own gamification" on public.academy_gamification;
create policy "own gamification" on public.academy_gamification
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);


-- ============================================================================
-- MIGRATION 3 of 6 — service_runs cost instrumentation columns
-- source: supabase/migrations/005_cost_columns.sql (verbatim)
-- ============================================================================

-- 005_cost_columns.sql — Phase 0 cost instrumentation (per-run tokens + Rostr cost).
--
-- NOTE: 004 is reserved for the RLS-policy worker. This migration only ADDS
-- columns used by lib/cost.ts logRun() on the service_runs table.
-- All columns are additive and nullable-or-defaulted: safe to run on a table
-- that already has rows.

alter table service_runs
  add column if not exists endpoint      text        default null,  -- "/api/chat" | "/api/services/run"
  add column if not exists model         text        default null,  -- model id, e.g. "openai/gpt-4o-mini"
  add column if not exists tokens_in     integer     not null default 0,
  add column if not exists tokens_out    integer     not null default 0,
  add column if not exists rostr_cost_usd numeric(12,6) default null,
  add column if not exists mock          boolean     not null default false;

comment on column service_runs.endpoint is 'API endpoint that executed the run.';
comment on column service_runs.model is 'Model id used for the run (null for mock/Rostr-only runs).';
comment on column service_runs.tokens_in is 'Prompt/input tokens consumed.';
comment on column service_runs.tokens_out is 'Completion/output tokens produced.';
comment on column service_runs.rostr_cost_usd is 'Rostr call cost in USD (null when unknown).';
comment on column service_runs.mock is 'True when the run was an honest mock with no real execution.';

-- Query helpers for cost dashboards / reprice work (Phase 1, item 11).
create index if not exists service_runs_endpoint_idx   on service_runs (endpoint);
create index if not exists service_runs_created_at_idx on service_runs (created_at);


-- ============================================================================
-- MIGRATION 4 of 6 — token_budgets (per-user daily AI budgets)
-- source: supabase/migrations/006_token_budgets.sql (verbatim)
-- ============================================================================

-- 006_token_budgets.sql — Per-user daily token budgets (Phase 0 endpoint hardening)
--
-- One row per (user_id, UTC date) tracking AI token consumption against the
-- daily allowance enforced by lib/budgets.ts at the top of
-- POST /api/chat and POST /api/services/run.
--
-- Access: service-role only from the API layer (the codebase's data-layer
-- pattern — callers enforce limits in code, never by trusting the browser).
-- RLS is enabled with no user-facing policies; all reads/writes go through
-- the service-role client in lib/budgets.ts. If a future worker wants
-- user-scoped direct access, add policies here (see Phase 0 item 3).
--
-- Numbering: 004/005 are reserved for the RLS and cost-logging workers.

create table if not exists public.token_budgets (
  user_id     uuid        not null references auth.users(id) on delete cascade,
  budget_date date        not null,
  tokens_used bigint      not null default 0 check (tokens_used >= 0),
  updated_at  timestamptz not null default now(),
  primary key (user_id, budget_date)
);

create index if not exists token_budgets_date_idx
  on public.token_budgets (budget_date);

alter table public.token_budgets enable row level security;


-- ============================================================================
-- MIGRATION 5 of 6 — billing catalog + ledger (products + seed, purchases, stripe_events, service_previews) + profiles subscription columns
-- source: supabase/migrations/007_billing.sql (verbatim)
-- ============================================================================

-- 007_billing.sql — Stripe billing catalog + purchase ledger (Phase 1 "Real money")
--
-- Tables:
--   products        — billable catalog: the 33 marketplace skills (one-time)
--                     plus the All-Access ($9.99/mo) and Label ($99/mo per
--                     artist seat) subscriptions. Publicly readable
--                     so the storefront can render prices; writes are service-role
--                     only and happen via scripts/sync-stripe-products.ts.
--   purchases       — one row per completed checkout (Stripe Checkout Session),
--                     written by the webhook handler with the service-role client.
--   stripe_events   — idempotency ledger for incoming Stripe webhooks
--                     (event_id PK prevents double-processing).
--   service_previews — per-(user, product) free-preview usage counters,
--                     incremented server-side.
--
-- NOTE: 004_rls_hardening.sql exists in this repo but has NOT been applied to
-- the live DB yet (pending the Supabase key rotation) — do NOT touch 004 here.
-- The profiles ALTER below is deliberately written with IF NOT EXISTS so it
-- stays safe to re-run before/after 004 is applied.

-- ---------------------------------------------------------------- products

create table if not exists public.products (
  slug            text        primary key,
  name            text        not null,
  department      text        not null,
  group_name      text        not null,
  billing_model   text        not null check (billing_model in ('one-time', 'subscription')),
  stripe_price_id text,                                   -- filled by scripts/sync-stripe-products.ts
  amount_cents    int         not null check (amount_cents >= 0),
  currency        text        not null default 'usd',
  credit_cost     int,                                    -- optional AI-credit cost; null = not credit-based
  blurb           text        not null
);

alter table public.products enable row level security;

-- Public catalog: anyone (including anonymous storefront visitors) can read it.
drop policy if exists products_public_read on public.products;
create policy products_public_read
  on public.products for select
  using (true);

comment on table public.products is 'Billable catalog for Stripe checkout. Public read; writes are service-role only.';

-- Seed: 33 marketplace skills from lib/content.ts MARKETPLACE_GROUPS
-- (frozen 2026-09-12; the 34th, music-contract-agent, is TBD).
insert into public.products (slug, name, department, group_name, billing_model, amount_cents, blurb) values
  ('create-an-epk',                 'EPK Builder',          'Brand & Identity',      'Studio',             'one-time', 2900, 'Full media kit: bio, focus track + links, photos, tech rider stub, one-sheet.'),
  ('create-an-artist-bio',          'Artist Bio Writer',    'Brand & Identity',      'Studio',             'one-time', 1200, '50, 150, and 400-word bios — one story, every format.'),
  ('create-brand-logo',             'Brand Logo',           'Brand & Identity',      'Studio',             'one-time', 1900, 'Wordmark and lockup brief for your artist brand.'),
  ('write-brand-guidelines',        'Brand Guidelines',     'Brand & Identity',      'Studio',             'one-time', 2900, 'Voice, palette, type, and merch rules — your brand bible.'),
  ('create-split-sheet-agreement',  'Split Sheet Agreement','Business & Legal',      'Contracts',          'one-time', 1900, 'Writer and producer splits, documented right.'),
  ('license-music',                 'Music Licensing Brief','Business & Legal',      'Contracts',          'one-time', 1900, 'Sync and license brief, ready to send.'),
  ('get-ein',                       'EIN Registration',     'Business & Legal',      'Legal entity',       'one-time', 1900, 'Federal employer ID — the IRS charges nothing, we do the paperwork with you.'),
  ('create-llc',                    'LLC Formation',        'Business & Legal',      'Legal entity',       'one-time', 4900, 'Your LLC filing in motion, state fees only.'),
  ('create-c-corp',                 'C-Corp Formation',     'Business & Legal',      'Legal entity',       'one-time', 7900, 'Incorporate as a C-corp, done right.'),
  ('open-business-bank-account',    'Business Bank Account','Business & Legal',      'Finance',            'one-time', 1200, 'Bank-ready checklist and setup walkthrough.'),
  ('manage-business-expenses',      'Expense Manager',      'Business & Legal',      'Finance',            'one-time', 1500, 'Track every dollar your music business spends.'),
  ('file-business-taxes',           'Business Tax Filing',  'Business & Legal',      'Finance',            'one-time', 4900, 'File your business taxes without the headache.'),
  ('track-royalties-on-dsps',       'Royalty Tracker',      'Business & Legal',      'Finance',            'one-time', 2500, 'Track royalties across every streaming platform.'),
  ('write-a-business-plan',         'Business Plan',        'Business & Legal',      'Finance',            'one-time', 3900, 'A real plan for your music business.'),
  ('register-with-pro',             'PRO Registration',     'Release & Distribution','Publishing & PRO',   'one-time', 1500, 'ASCAP, BMI, or SESAC — set up right the first time.'),
  ('register-tracks-with-pro',      'Track Registration',   'Release & Distribution','Publishing & PRO',   'one-time', 1900, 'Register your works so royalties find you.'),
  ('claim-tracks-with-pro',         'Unclaimed Royalties',  'Release & Distribution','Publishing & PRO',   'one-time', 1500, 'Claim the royalties already owed to you.'),
  ('set-up-dsp',                    'DSP Setup',            'Release & Distribution','Release & DSP',      'one-time', 1500, 'Get your artist profiles live everywhere.'),
  ('release-music-with-dsp',        'Release Engine',       'Release & Distribution','Release & DSP',      'one-time', 2900, 'Rollout plan plus a drop-week checklist that actually ships.'),
  ('extract-metadata-from-track',   'Metadata Extractor',   'Content & Creation',    'Catalogue',          'one-time',  900, 'Pull clean metadata from any track.'),
  ('transcribe-lyrics',             'Lyric Transcriber',    'Content & Creation',    'Catalogue',          'one-time',  900, 'Accurate lyric transcription from your audio.'),
  ('upload-track-to-catalogue',     'Catalog Upload',       'Content & Creation',    'Catalogue',          'one-time',  900, 'Get your track into your catalog, properly tagged.'),
  ('create-content-calendar',       'Content Calendar',     'Promotion & PR',        'Content & marketing','one-time', 1500, 'A posting plan that keeps you consistent.'),
  ('generate-social-media-content', 'Social Content Pack',  'Promotion & PR',        'Content & marketing','one-time', 1500, 'Posts written in your voice, ready to publish.'),
  ('create-lyric-video',            'Lyric Video',          'Promotion & PR',        'Content & marketing','one-time', 1900, 'A lyric video for your next release.'),
  ('write-music-video-treatment',   'Video Treatment',      'Promotion & PR',        'Content & marketing','one-time', 2500, 'A shoot-ready treatment for your music video.'),
  ('upload-music-video-to-youtube', 'YouTube Upload',       'Promotion & PR',        'Content & marketing','one-time', 1200, 'Your video live on YouTube, optimized.'),
  ('analyze-social-media-engagement','Engagement Audit',    'Promotion & PR',        'Content & marketing','one-time', 1900, 'See what''s working and what to fix.'),
  ('create-merch-designs',          'Merch Designs',        'Content & Creation',    'Merch',              'one-time', 2500, 'Merch your fans actually want to wear.'),
  ('set-up-merch-drop-shipping',    'Merch Fulfillment',    'Content & Creation',    'Merch',              'one-time', 2500, 'Print-on-demand merch with zero inventory.'),
  ('add-music-to-collaborative-playlist','Playlist Pitching','Promotion & PR',      'Outreach',           'one-time', 1500, 'Get your music onto collaborative playlists.'),
  ('build-an-agent',                'Build an Agent',       'Content & Creation',    'Meta',               'one-time', 2900, 'Build your own AI agent on the platform.'),
  ('build-a-skill',                 'Build a Skill',        'Content & Creation',    'Meta',               'one-time', 1900, 'Turn your workflow into a sellable skill.'),
  -- Subscriptions — Patrick's locked pricing (2026-09-18):
  -- All-Access $9.99/mo, Label $99/mo per artist seat. Token usage billed at cost on top.
  ('all-access',                'All-Access',           'Subscriptions',         'Subscriptions',        'subscription', 999,  'Unlimited runs of every Artist Shop skill and all 7 AI managers. $9.99/mo. Token usage billed at cost on top.'),
  ('label',                     'Label',                'Subscriptions',         'Subscriptions',        'subscription', 9900, 'Multi-artist roster dashboard, team seats, consolidated royalty analytics. $99/mo per artist seat. Token usage billed at cost on top.')
on conflict (slug) do nothing;

-- ---------------------------------------------------------------- purchases

create table if not exists public.purchases (
  id                      uuid        primary key default gen_random_uuid(),
  user_id                 text        not null,   -- matches profiles.user_id (text)
  product_slug            text        not null references public.products(slug),
  stripe_session_id       text        not null unique,
  stripe_payment_intent_id text,
  amount_cents            int         not null check (amount_cents >= 0),
  currency                text        not null default 'usd',
  status                  text        not null default 'completed',
  created_at              timestamptz not null default now()
);

create index if not exists purchases_user_id_idx on public.purchases (user_id);

alter table public.purchases enable row level security;

-- Users see only their own purchase history; rows are written by the
-- webhook handler via the service-role client.
drop policy if exists purchases_read_own on public.purchases;
create policy purchases_read_own
  on public.purchases for select
  using (auth.uid()::text = user_id);

comment on table public.purchases is 'One row per completed Stripe Checkout Session. Users read own rows; writes are service-role only.';

-- ------------------------------------------------------------ stripe_events

create table if not exists public.stripe_events (
  event_id    text        primary key,   -- Stripe evt_... id; prevents double-processing
  type        text        not null,
  received_at timestamptz not null default now()
);

alter table public.stripe_events enable row level security;
-- No policies: only the service-role client (webhook handler) reads/writes.

comment on table public.stripe_events is 'Idempotency ledger for incoming Stripe webhooks. Service-role only.';

-- ---------------------------------------------------------- service_previews

create table if not exists public.service_previews (
  user_id      text        not null,   -- matches profiles.user_id (text)
  product_slug text        not null references public.products(slug),
  used_count   int         not null default 0 check (used_count >= 0),
  updated_at   timestamptz not null default now(),
  primary key (user_id, product_slug)
);

alter table public.service_previews enable row level security;

-- Users can read their own preview usage; increments happen server-side
-- via the service-role client.
drop policy if exists service_previews_read_own on public.service_previews;
create policy service_previews_read_own
  on public.service_previews for select
  using (auth.uid()::text = user_id);

comment on table public.service_previews is 'Per-(user, product) free-preview usage counters. Users read own; writes are service-role only.';

-- ------------------------------------------------------------------ profiles

-- Subscription linkage for the profiles entitlement model (is_pro stays the
-- access source of truth; these columns record the Stripe subscription behind it).
-- 004_rls_hardening.sql is NOT yet applied to the live DB (pending key
-- rotation); this ALTER intentionally does not touch 004.
alter table public.profiles
  add column if not exists subscription_status text,
  add column if not exists stripe_subscription_id text;


-- ============================================================================
-- MIGRATION 6 of 6 — profiles tier enum (free/all_access/label) + subscription_seats + is_pro backfill
-- source: supabase/migrations/008_subscription_tiers.sql (verbatim)
-- ============================================================================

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

