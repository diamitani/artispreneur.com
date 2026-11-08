-- 042_data_layer_spine.sql — Data layer Phase 1: events, opportunities and
-- the issues queue behind the Cloudflare data API (apps/data-api).
-- UNAPPLIED. Production applies this by hand (Patrick). Do NOT apply from
-- app code, CI or an agent.
--
-- Additive only: three new tables and two public views. Nothing existing
-- changes. The directory itself is served from the existing
-- directory_listings_public view (no contact columns), unchanged.
--
-- Every spine row carries the record envelope (plan: "own it, license it, or
-- link to it"): source_name, source_url, license, last_checked_at and a 0–1
-- confidence. Rows under 0.7 are hidden from the public views until a person
-- reviews them. We store a summary and a link, never copied text.
--
-- Access model:
--   spine_events / spine_opportunities — RLS on, no policies, no grants:
--     written server-side (service role) by ingestion jobs only.
--   spine_events_public / spine_opportunities_public — anon/authenticated
--     SELECT. Views run as their owner (like directory_listings_public) and
--     expose only public columns of rows with confidence >= 0.7.
--   data_issues — RLS on, no policies, no grants: the Worker inserts with
--     the service role; people triage in the Supabase dashboard.
--
-- Until this is applied, the API answers events/opportunities with an
-- honest "not loaded yet" notice and report_issue returns an error.

create table if not exists public.spine_events (
  id              uuid        primary key default gen_random_uuid(),
  title           text        not null,
  summary         text,
  city            text,
  state           text,
  genres          text[]      not null default '{}',
  venue_listing_id uuid       references public.directory_listings (id) on delete set null,
  starts_at       timestamptz not null,
  ends_at         timestamptz,
  link_url        text        not null,
  source_name     text        not null,
  source_url      text,
  license         text        not null,
  last_checked_at timestamptz not null default now(),
  confidence      numeric(3,2) not null default 0.5 check (confidence between 0 and 1),
  external_key    text,       -- connector's own id, for dedupe on re-ingest
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  unique (source_name, external_key)
);
comment on table public.spine_events is 'Data layer: shows, festivals, showcases. Written by ingestion (service role). Public read via spine_events_public.';
create index if not exists spine_events_starts_idx on public.spine_events (starts_at);
create index if not exists spine_events_city_idx on public.spine_events (lower(city), starts_at);

create table if not exists public.spine_opportunities (
  id               uuid        primary key default gen_random_uuid(),
  title            text        not null,
  summary          text,
  opportunity_type text        not null check (opportunity_type in ('grant','showcase','festival','sync','residency','job','other')),
  city             text,
  state            text,
  genres           text[]      not null default '{}',
  deadline         date,
  link_url         text        not null,
  source_name      text        not null,
  source_url       text,
  license          text        not null,
  last_checked_at  timestamptz not null default now(),
  confidence       numeric(3,2) not null default 0.5 check (confidence between 0 and 1),
  external_key     text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  unique (source_name, external_key)
);
comment on table public.spine_opportunities is 'Data layer: open calls (grants, showcases, sync, residencies, jobs). Summary + link only, never copied text.';
create index if not exists spine_opportunities_deadline_idx on public.spine_opportunities (deadline);
create index if not exists spine_opportunities_type_idx on public.spine_opportunities (opportunity_type, deadline);

create table if not exists public.data_issues (
  id               uuid        primary key default gen_random_uuid(),
  record_id        text,
  record_type      text,
  kind             text        not null check (kind in ('wrong_data','bad_output','opt_out','other')),
  message          text        not null check (char_length(message) between 1 and 2000),
  reporter_contact text,
  client           text        not null,          -- 'rest' | 'mcp'
  status           text        not null default 'open' check (status in ('open','triaged','fixed','wont_fix')),
  severity         text        check (severity in ('low','medium','high')),
  created_at       timestamptz not null default now(),
  resolved_at      timestamptz
);
comment on table public.data_issues is 'Reports from POST /v1/feedback and the report_issue MCP tool. Opt-outs must be honored within 7 days.';
create index if not exists data_issues_open_idx on public.data_issues (status, created_at desc);

alter table public.spine_events enable row level security;
alter table public.spine_opportunities enable row level security;
alter table public.data_issues enable row level security;
revoke all on public.spine_events, public.spine_opportunities, public.data_issues from anon, authenticated;

create or replace view public.spine_events_public as
select id, title, summary, city, state, genres, starts_at, ends_at, link_url,
       source_name, source_url, license, last_checked_at, confidence
from public.spine_events
where confidence >= 0.7;
comment on view public.spine_events_public is 'Public events surface for the data API. Only rows with confidence >= 0.7.';

create or replace view public.spine_opportunities_public as
select id, title, summary, opportunity_type, city, state, genres, deadline, link_url,
       source_name, source_url, license, last_checked_at, confidence
from public.spine_opportunities
where confidence >= 0.7;
comment on view public.spine_opportunities_public is 'Public opportunities surface for the data API. Only rows with confidence >= 0.7.';

grant select on public.spine_events_public, public.spine_opportunities_public to anon, authenticated;
