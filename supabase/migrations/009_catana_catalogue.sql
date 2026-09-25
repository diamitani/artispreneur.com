-- ============================================================================
-- 009_catana_catalogue.sql
-- Catana: AI-Powered Music Catalogue Management & Ecosystem Extensions
-- ============================================================================

-- 1. Storage Quota on Profiles
alter table profiles add column if not exists storage_used_bytes bigint default 0;
alter table profiles add column if not exists storage_limit_bytes bigint default 5368709120; -- 5GB default free tier

-- 2. Enhanced Catalog Tracks Attributes
alter table catalog_tracks add column if not exists duration_seconds int;
alter table catalog_tracks add column if not exists bpm int;
alter table catalog_tracks add column if not exists musical_key text;
alter table catalog_tracks add column if not exists primary_genre text;
alter table catalog_tracks add column if not exists sub_genres text[];
alter table catalog_tracks add column if not exists audio_file_url text;
alter table catalog_tracks add column if not exists audio_file_size bigint;
alter table catalog_tracks add column if not exists audio_format text; -- mp3, wav, flac, aiff
alter table catalog_tracks add column if not exists cover_art_url text;
alter table catalog_tracks add column if not exists lyrics text;
alter table catalog_tracks add column if not exists release_date date;
alter table catalog_tracks add column if not exists completeness_score int default 0; -- 0-100
alter table catalog_tracks add column if not exists sync_ready boolean default false;
alter table catalog_tracks add column if not exists copyright_alert boolean default false;
alter table catalog_tracks add column if not exists dsp_links jsonb default '{}'::jsonb;
alter table catalog_tracks add column if not exists audio_features jsonb default '{}'::jsonb; -- frequency, theme, mood

-- 3. Split Sheets & Ownership Table
create table if not exists catalog_splits (
  id uuid primary key default gen_random_uuid(),
  track_id uuid not null references catalog_tracks(id) on delete cascade,
  user_id text not null,
  collaborator_name text not null,
  collaborator_email text,
  role text not null, -- producer, songwriter, featured_artist, mixer
  publishing_percentage numeric(5,2) not null default 0.00,
  master_percentage numeric(5,2) not null default 0.00,
  pro_affiliation text, -- ASCAP, BMI, SESAC, PRS, SOCAN
  pro_cae_ipi text,
  signature_status text not null default 'draft', -- draft, pending_signature, signed, rejected
  signed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists catalog_splits_track_idx on catalog_splits(track_id);
create index if not exists catalog_splits_user_idx on catalog_splits(user_id);

-- 4. Track Assets (Stems, Contracts, Artwork, Lyrics, Sheets)
create table if not exists catalog_assets (
  id uuid primary key default gen_random_uuid(),
  track_id uuid not null references catalog_tracks(id) on delete cascade,
  user_id text not null,
  asset_type text not null, -- master_wav, mp3_preview, stem_zip, cover_art, contract_pdf, split_sheet_pdf, lyrics_doc
  file_name text not null,
  file_url text not null,
  file_size_bytes bigint not null,
  mime_type text not null,
  created_at timestamptz not null default now()
);

create index if not exists catalog_assets_track_idx on catalog_assets(track_id);
create index if not exists catalog_assets_user_idx on catalog_assets(user_id);

-- 5. DSP Sync & Royalties Aggregation
create table if not exists catalog_dsp_sync (
  id uuid primary key default gen_random_uuid(),
  track_id uuid not null references catalog_tracks(id) on delete cascade,
  user_id text not null,
  platform text not null, -- spotify, apple_music, youtube, soundcloud, pandora
  platform_track_id text not null,
  platform_url text,
  stream_count bigint default 0,
  estimated_royalties numeric(10,2) default 0.00,
  unclaimed_royalties numeric(10,2) default 0.00,
  last_synced_at timestamptz not null default now()
);

create index if not exists catalog_dsp_sync_track_idx on catalog_dsp_sync(track_id);
create index if not exists catalog_dsp_sync_user_idx on catalog_dsp_sync(user_id);

-- 6. Row Level Security Hardening
alter table catalog_splits enable row level security;
alter table catalog_assets enable row level security;
alter table catalog_dsp_sync enable row level security;

create policy "own catalog splits" on catalog_splits for all to authenticated
  using (auth.uid()::text = user_id) with check (auth.uid()::text = user_id);

create policy "own catalog assets" on catalog_assets for all to authenticated
  using (auth.uid()::text = user_id) with check (auth.uid()::text = user_id);

create policy "own catalog dsp sync" on catalog_dsp_sync for all to authenticated
  using (auth.uid()::text = user_id) with check (auth.uid()::text = user_id);

grant select, insert, update, delete on catalog_splits to authenticated;
grant select, insert, update, delete on catalog_assets to authenticated;
grant select, insert, update, delete on catalog_dsp_sync to authenticated;

revoke all on catalog_splits from anon;
revoke all on catalog_assets from anon;
revoke all on catalog_dsp_sync from anon;
