-- 063_music_talent_index.sql
-- Music Talent Index V1: canonical, claimable, permissioned-contact graph.
--
-- Additive only. Existing directory_listings, artist_listings,
-- artist_contacts, and Stagecraft venue tables are linked, never replaced.
-- Production application is Patrick's decision. Do not apply from app code,
-- CI, or an agent without his explicit approval.
--
-- Privacy model (copies the 021_artist_contacts pattern):
--   * Every talent_* table has RLS on, no policies, and REVOKE ALL from
--     anon/authenticated. Only server routes using service_role touch them.
--   * Public discovery reads talent_entities_public only. That view selects
--     public fields and a contact_route_exists boolean. It never selects
--     contact values, raw source records, or match-review data.
--   * The view runs with owner rights (like directory_listings_public) so
--     anon can read public rows while base tables stay locked. Writes on the
--     view are revoked from anon/authenticated in this migration.

create extension if not exists pgcrypto;
create extension if not exists pg_trgm;

create table if not exists public.talent_sources (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  source_type text not null check (source_type in ('import','api','partner_feed','user_submission','manual','open_dataset')),
  owner text,
  license_or_terms text not null,
  contact_basis text,
  homepage_url text,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.talent_import_batches (
  id uuid primary key default gen_random_uuid(),
  source_id uuid not null references public.talent_sources(id),
  file_name text,
  file_sha256 text,
  row_count integer,
  imported_by text,
  status text not null default 'landed' check (status in ('landed','normalized','matched','published','rejected')),
  report jsonb not null default '{}'::jsonb,
  imported_at timestamptz not null default now()
);

create table if not exists public.talent_entities (
  id uuid primary key default gen_random_uuid(),
  public_id text not null unique,
  entity_type text not null check (entity_type in ('person','group','company','venue','festival','label','publisher','studio','school','organization')),
  canonical_name text not null,
  sort_name text,
  status text not null default 'active' check (status in ('active','inactive','deceased','dissolved','merged','hidden')),
  city text,
  region text,
  country_code char(2),
  summary text,
  organization_name text,
  availability text,
  claimed_by_user_id text,
  verification_status text not null default 'unverified' check (verification_status in ('unverified','source_verified','claimed','identity_verified')),
  confidence numeric(5,4) not null default 0.5000,
  completeness_score numeric(5,4) not null default 0,
  contactability_score numeric(5,4) not null default 0,
  last_verified_at timestamptz,
  merged_into_entity_id uuid references public.talent_entities(id) on delete set null,
  artist_listing_id uuid unique references public.artist_listings(id) on delete set null,
  directory_listing_id uuid unique references public.directory_listings(id) on delete set null,
  venue_id uuid unique references public.venues(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists talent_entities_name_trgm_idx
  on public.talent_entities using gin (canonical_name gin_trgm_ops);
create index if not exists talent_entities_type_country_idx
  on public.talent_entities (entity_type, country_code);
create index if not exists talent_entities_city_idx
  on public.talent_entities (lower(city), country_code);
create index if not exists talent_entities_status_idx
  on public.talent_entities (status, verification_status);

create table if not exists public.talent_source_records (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid references public.talent_import_batches(id) on delete set null,
  source_id uuid not null references public.talent_sources(id),
  source_record_id text not null,
  content_hash text not null,
  raw jsonb not null,
  normalized jsonb,
  match_status text not null default 'unmatched' check (match_status in ('unmatched','auto_matched','review','matched','rejected')),
  canonical_entity_id uuid references public.talent_entities(id) on delete set null,
  match_confidence numeric(5,4),
  created_at timestamptz not null default now(),
  unique (source_id, source_record_id, content_hash)
);

create table if not exists public.talent_entity_aliases (
  id uuid primary key default gen_random_uuid(),
  entity_id uuid not null references public.talent_entities(id) on delete cascade,
  alias text not null,
  alias_type text not null default 'alternate_name',
  source_id uuid references public.talent_sources(id) on delete set null,
  confidence numeric(5,4) not null default 0.8000,
  created_at timestamptz not null default now(),
  unique (entity_id, alias, alias_type)
);
create index if not exists talent_entity_aliases_trgm_idx
  on public.talent_entity_aliases using gin (alias gin_trgm_ops);

create table if not exists public.talent_external_identifiers (
  id uuid primary key default gen_random_uuid(),
  entity_id uuid not null references public.talent_entities(id) on delete cascade,
  scheme text not null,
  value text not null,
  normalized_value text not null,
  url text,
  source_id uuid references public.talent_sources(id) on delete set null,
  confidence numeric(5,4) not null default 0.9000,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  unique (entity_id, scheme, normalized_value)
);
create index if not exists talent_external_identifiers_lookup_idx
  on public.talent_external_identifiers (scheme, normalized_value);

create table if not exists public.talent_roles (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  parent_slug text,
  category text not null,
  description text
);

insert into public.talent_roles (slug, name, category) values
  ('artist', 'Artist', 'creative'),
  ('singer', 'Singer', 'creative'),
  ('rapper', 'Rapper', 'creative'),
  ('songwriter', 'Songwriter', 'creative'),
  ('composer', 'Composer', 'creative'),
  ('producer', 'Producer', 'creative'),
  ('beatmaker', 'Beatmaker', 'creative'),
  ('musician', 'Musician', 'creative'),
  ('session_musician', 'Session Musician', 'creative'),
  ('dj', 'DJ', 'creative'),
  ('arranger', 'Arranger', 'creative'),
  ('vocal_producer', 'Vocal Producer', 'creative'),
  ('mix_engineer', 'Mix Engineer', 'technical'),
  ('mastering_engineer', 'Mastering Engineer', 'technical'),
  ('recording_engineer', 'Recording Engineer', 'technical'),
  ('live_sound_engineer', 'Live Sound Engineer', 'live'),
  ('tour_manager', 'Tour Manager', 'live'),
  ('booking_agent', 'Booking Agent', 'live'),
  ('talent_buyer', 'Talent Buyer', 'live'),
  ('promoter', 'Promoter', 'live'),
  ('venue_operator', 'Venue Operator', 'live'),
  ('festival_programmer', 'Festival Programmer', 'live'),
  ('artist_manager', 'Artist Manager', 'business'),
  ('label_executive', 'Label Executive', 'business'),
  ('ar_executive', 'A&R Executive', 'business'),
  ('publisher', 'Publisher', 'business'),
  ('publishing_executive', 'Publishing Executive', 'business'),
  ('sync_agent', 'Sync Agent', 'business'),
  ('music_supervisor', 'Music Supervisor', 'business'),
  ('distributor', 'Distributor', 'business'),
  ('marketer', 'Marketer', 'business'),
  ('publicist', 'Publicist', 'media'),
  ('journalist', 'Journalist', 'media'),
  ('playlist_curator', 'Playlist Curator', 'media'),
  ('radio_programmer', 'Radio Programmer', 'media'),
  ('content_creator', 'Content Creator', 'media'),
  ('photographer', 'Photographer', 'media'),
  ('videographer', 'Videographer', 'media'),
  ('graphic_designer', 'Graphic Designer', 'media'),
  ('music_lawyer', 'Music Lawyer', 'legal_finance'),
  ('business_manager', 'Business Manager', 'legal_finance'),
  ('accountant', 'Accountant', 'legal_finance'),
  ('royalty_administrator', 'Royalty Administrator', 'legal_finance'),
  ('educator', 'Educator', 'education'),
  ('vocal_coach', 'Vocal Coach', 'education'),
  ('instrument_teacher', 'Instrument Teacher', 'education'),
  ('studio_owner', 'Studio Owner', 'technical'),
  ('label_owner', 'Label Owner', 'business'),
  ('management_company', 'Management Company', 'business'),
  ('booking_agency', 'Booking Agency', 'live'),
  ('venue', 'Venue', 'live'),
  ('festival', 'Festival', 'live'),
  ('record_label', 'Record Label', 'business'),
  ('music_publisher', 'Music Publisher', 'business'),
  ('recording_studio', 'Recording Studio', 'technical'),
  ('music_school', 'Music School', 'education')
on conflict (slug) do nothing;

create table if not exists public.talent_entity_roles (
  id uuid primary key default gen_random_uuid(),
  entity_id uuid not null references public.talent_entities(id) on delete cascade,
  role_id uuid not null references public.talent_roles(id) on delete cascade,
  organization_entity_id uuid references public.talent_entities(id) on delete set null,
  title text,
  is_primary boolean not null default false,
  is_current boolean,
  start_date date,
  end_date date,
  source_id uuid references public.talent_sources(id) on delete set null,
  confidence numeric(5,4) not null default 0.8000,
  observed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (entity_id, role_id, organization_entity_id, title)
);

create table if not exists public.talent_relationships (
  id uuid primary key default gen_random_uuid(),
  subject_entity_id uuid not null references public.talent_entities(id) on delete cascade,
  predicate text not null,
  object_entity_id uuid not null references public.talent_entities(id) on delete cascade,
  role_slug text,
  is_current boolean,
  start_date date,
  end_date date,
  source_id uuid references public.talent_sources(id) on delete set null,
  confidence numeric(5,4) not null default 0.8000,
  observed_at timestamptz,
  created_at timestamptz not null default now(),
  check (subject_entity_id <> object_entity_id)
);
create index if not exists talent_relationships_subject_idx
  on public.talent_relationships (subject_entity_id, predicate);
create index if not exists talent_relationships_object_idx
  on public.talent_relationships (object_entity_id, predicate);

create table if not exists public.talent_catalog_items (
  id uuid primary key default gen_random_uuid(),
  item_type text not null check (item_type in ('recording','work','release','video','live_show')),
  title text not null,
  isrc text,
  iswc text,
  release_date date,
  source_id uuid references public.talent_sources(id) on delete set null,
  confidence numeric(5,4) not null default 0.8000,
  created_at timestamptz not null default now()
);
create unique index if not exists talent_catalog_items_isrc_idx
  on public.talent_catalog_items (isrc) where isrc is not null;
create unique index if not exists talent_catalog_items_iswc_idx
  on public.talent_catalog_items (iswc) where iswc is not null;

create table if not exists public.talent_credits (
  id uuid primary key default gen_random_uuid(),
  entity_id uuid not null references public.talent_entities(id) on delete cascade,
  catalog_item_id uuid not null references public.talent_catalog_items(id) on delete cascade,
  role_id uuid references public.talent_roles(id) on delete set null,
  credit_text text,
  share_percent numeric(7,4),
  source_id uuid references public.talent_sources(id) on delete set null,
  confidence numeric(5,4) not null default 0.8000,
  observed_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.talent_taxonomy_terms (
  id uuid primary key default gen_random_uuid(),
  taxonomy text not null check (taxonomy in ('genre','instrument','skill','language','market','service','availability')),
  slug text not null,
  name text not null,
  parent_slug text,
  unique (taxonomy, slug)
);

insert into public.talent_taxonomy_terms (taxonomy, slug, name) values
  ('genre','indie','Indie'),('genre','hip-hop','Hip-hop'),('genre','electronic','Electronic'),
  ('genre','jazz','Jazz'),('genre','folk','Folk'),('genre','afrobeats','Afrobeats'),
  ('genre','rock','Rock'),('genre','rnb','R&B'),('genre','pop','Pop'),('genre','country','Country'),
  ('genre','classical','Classical'),('genre','latin','Latin'),('genre','gospel','Gospel'),
  ('skill','beatmaking','Beatmaking'),('skill','arrangement','Arrangement'),
  ('skill','live-performance','Live performance'),('skill','vocal-production','Vocal production'),
  ('skill','sync-licensing','Sync licensing'),('skill','touring','Touring'),
  ('instrument','vocals','Vocals'),('instrument','guitar','Guitar'),('instrument','piano','Piano'),
  ('instrument','drums','Drums'),('instrument','bass','Bass'),('instrument','violin','Violin'),
  ('language','en','English'),('language','es','Spanish'),('language','fr','French'),
  ('language','pt','Portuguese'),('language','de','German'),('language','ko','Korean'),
  ('availability','available','Available'),('availability','booking','Booking'),
  ('availability','not-available','Not available')
on conflict (taxonomy, slug) do nothing;

create table if not exists public.talent_entity_terms (
  entity_id uuid not null references public.talent_entities(id) on delete cascade,
  term_id uuid not null references public.talent_taxonomy_terms(id) on delete cascade,
  weight numeric(5,4) not null default 1,
  source_id uuid references public.talent_sources(id) on delete set null,
  confidence numeric(5,4) not null default 0.8000,
  primary key (entity_id, term_id)
);

-- Private by default. Never expose raw values in public search or profiles.
create table if not exists public.talent_contact_points (
  id uuid primary key default gen_random_uuid(),
  entity_id uuid not null references public.talent_entities(id) on delete cascade,
  channel text not null check (channel in ('email','phone','booking_form','contact_form','social_dm','agent_route','manager_route')),
  value text,
  normalized_value text,
  route_entity_id uuid references public.talent_entities(id) on delete set null,
  visibility text not null default 'private' check (visibility in ('public_business','permissioned','private')),
  lawful_basis text,
  consent_status text not null default 'unknown' check (consent_status in ('unknown','consented','opted_out','do_not_contact')),
  verification_status text not null default 'unverified' check (verification_status in ('unverified','deliverable','bounced','confirmed')),
  source_id uuid references public.talent_sources(id) on delete set null,
  verified_at timestamptz,
  last_contacted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists talent_contact_points_entity_idx
  on public.talent_contact_points (entity_id, channel, visibility);
create index if not exists talent_contact_points_normalized_idx
  on public.talent_contact_points (channel, normalized_value);

create table if not exists public.talent_field_claims (
  id uuid primary key default gen_random_uuid(),
  entity_id uuid not null references public.talent_entities(id) on delete cascade,
  field_name text not null,
  value jsonb not null,
  source_record_id uuid references public.talent_source_records(id) on delete set null,
  source_id uuid references public.talent_sources(id) on delete set null,
  confidence numeric(5,4) not null default 0.8000,
  status text not null default 'accepted' check (status in ('accepted','disputed','superseded','rejected')),
  observed_at timestamptz,
  valid_from date,
  valid_to date,
  created_at timestamptz not null default now()
);

create table if not exists public.talent_metrics (
  id uuid primary key default gen_random_uuid(),
  entity_id uuid not null references public.talent_entities(id) on delete cascade,
  platform text not null,
  metric text not null,
  value numeric not null,
  observed_at timestamptz not null,
  source_id uuid references public.talent_sources(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists talent_metrics_entity_time_idx
  on public.talent_metrics (entity_id, platform, metric, observed_at desc);

create table if not exists public.talent_match_candidates (
  id uuid primary key default gen_random_uuid(),
  left_entity_id uuid references public.talent_entities(id) on delete cascade,
  right_entity_id uuid references public.talent_entities(id) on delete cascade,
  match_probability numeric(5,4) not null,
  match_reasons jsonb not null default '[]'::jsonb,
  decision text not null default 'pending' check (decision in ('pending','merge','separate','needs_info')),
  decided_by text,
  decided_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.talent_entity_merges (
  id uuid primary key default gen_random_uuid(),
  surviving_entity_id uuid not null references public.talent_entities(id),
  merged_entity_id uuid not null references public.talent_entities(id),
  reason text not null,
  match_probability numeric(5,4),
  decided_by text,
  undone_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.talent_claim_requests (
  id uuid primary key default gen_random_uuid(),
  entity_id uuid not null references public.talent_entities(id) on delete cascade,
  user_id text not null,
  claimant_email text,
  evidence jsonb not null default '[]'::jsonb,
  message text,
  status text not null default 'pending' check (status in ('pending','approved','rejected','needs_info')),
  decision_reasons jsonb not null default '[]'::jsonb,
  reviewed_by text,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index if not exists talent_claim_requests_one_pending_idx
  on public.talent_claim_requests (entity_id, user_id) where status = 'pending';

create table if not exists public.talent_correction_requests (
  id uuid primary key default gen_random_uuid(),
  entity_id uuid not null references public.talent_entities(id) on delete cascade,
  user_id text,
  field_name text not null,
  proposed_value jsonb not null,
  status text not null default 'pending' check (status in ('pending','approved','rejected','needs_info')),
  reviewed_by text,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

-- Queued only. This table never sends anything by itself.
create table if not exists public.talent_contact_requests (
  id uuid primary key default gen_random_uuid(),
  entity_id uuid not null references public.talent_entities(id) on delete cascade,
  sender_user_id text not null,
  purpose text not null,
  message text not null check (char_length(message) between 20 and 4000),
  status text not null default 'queued_not_sent' check (status in ('queued_not_sent','approved_to_send','sent','rejected','expired')),
  decision_reasons jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists talent_contact_requests_sender_idx
  on public.talent_contact_requests (sender_user_id, created_at desc);
create index if not exists talent_contact_requests_entity_idx
  on public.talent_contact_requests (entity_id, created_at desc);

create table if not exists public.talent_audit_log (
  id uuid primary key default gen_random_uuid(),
  actor text,
  action text not null,
  entity_id uuid references public.talent_entities(id) on delete set null,
  detail jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.talent_search_documents (
  entity_id uuid primary key references public.talent_entities(id) on delete cascade,
  document jsonb not null,
  indexed_at timestamptz
);

-- Public discovery surface: public fields only, contact route as boolean.
create or replace view public.talent_entities_public as
select
  e.id,
  e.public_id,
  e.entity_type,
  e.canonical_name,
  e.status,
  e.city,
  e.region,
  e.country_code,
  e.summary,
  e.organization_name,
  e.availability,
  e.verification_status,
  e.confidence,
  e.completeness_score,
  e.contactability_score,
  e.last_verified_at,
  e.updated_at,
  coalesce(
    (select array_agg(distinct a.alias) from public.talent_entity_aliases a where a.entity_id = e.id),
    array[]::text[]
  ) as aliases,
  coalesce(
    (select array_agg(distinct r.slug)
       from public.talent_entity_roles er
       join public.talent_roles r on r.id = er.role_id
      where er.entity_id = e.id),
    array[]::text[]
  ) as roles,
  coalesce(
    (select array_agg(distinct t.slug)
       from public.talent_entity_terms et
       join public.talent_taxonomy_terms t on t.id = et.term_id
      where et.entity_id = e.id and t.taxonomy = 'genre'),
    array[]::text[]
  ) as genres,
  coalesce(
    (select array_agg(distinct t.slug)
       from public.talent_entity_terms et
       join public.talent_taxonomy_terms t on t.id = et.term_id
      where et.entity_id = e.id and t.taxonomy = 'skill'),
    array[]::text[]
  ) as skills,
  coalesce(
    (select array_agg(distinct t.slug)
       from public.talent_entity_terms et
       join public.talent_taxonomy_terms t on t.id = et.term_id
      where et.entity_id = e.id and t.taxonomy = 'instrument'),
    array[]::text[]
  ) as instruments,
  coalesce(
    (select array_agg(distinct t.slug)
       from public.talent_entity_terms et
       join public.talent_taxonomy_terms t on t.id = et.term_id
      where et.entity_id = e.id and t.taxonomy = 'language'),
    array[]::text[]
  ) as languages,
  exists (
    select 1 from public.talent_contact_points cp
     where cp.entity_id = e.id
       and cp.consent_status not in ('opted_out','do_not_contact')
       and cp.verification_status <> 'bounced'
       and (cp.lawful_basis is not null or cp.consent_status = 'consented')
       and (cp.value is not null or cp.route_entity_id is not null)
  ) as contact_route_exists
from public.talent_entities e
where e.status not in ('hidden','merged');

comment on view public.talent_entities_public is
  'Music Talent Index public discovery surface. Public fields only; contact route exposed as boolean, never as a value.';

-- Lock every base table down. Service role bypasses RLS for server routes.
do $$
declare
  t text;
begin
  foreach t in array array[
    'talent_sources','talent_import_batches','talent_entities','talent_source_records',
    'talent_entity_aliases','talent_external_identifiers','talent_roles','talent_entity_roles',
    'talent_relationships','talent_catalog_items','talent_credits','talent_taxonomy_terms',
    'talent_entity_terms','talent_contact_points','talent_field_claims','talent_metrics',
    'talent_match_candidates','talent_entity_merges','talent_claim_requests',
    'talent_correction_requests','talent_contact_requests','talent_audit_log',
    'talent_search_documents'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end $$;

revoke insert, update, delete, truncate, references, trigger
  on public.talent_entities_public from anon, authenticated;
grant select on public.talent_entities_public to anon, authenticated;

-- Rollback (manual, Patrick-approved only):
--   drop view if exists public.talent_entities_public;
--   drop table if exists public.talent_search_documents, public.talent_audit_log,
--     public.talent_contact_requests, public.talent_correction_requests,
--     public.talent_claim_requests, public.talent_entity_merges,
--     public.talent_match_candidates, public.talent_metrics,
--     public.talent_field_claims, public.talent_contact_points,
--     public.talent_entity_terms, public.talent_taxonomy_terms,
--     public.talent_credits, public.talent_catalog_items,
--     public.talent_relationships, public.talent_entity_roles,
--     public.talent_roles, public.talent_external_identifiers,
--     public.talent_entity_aliases, public.talent_source_records,
--     public.talent_entities, public.talent_import_batches,
--     public.talent_sources cascade;
