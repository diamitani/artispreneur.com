-- 015_artist_profile_assets.sql
-- Private artist materials used only by authenticated server routes and the
-- owning artist's LLM context. No browser client receives a storage key.

create table if not exists public.artist_assets (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  asset_kind text not null check (asset_kind in (
    'press_kit', 'lyrics', 'release_brief', 'bio', 'reference', 'audio', 'artwork'
  )),
  file_name text not null,
  storage_path text not null unique,
  mime_type text not null,
  file_size_bytes bigint not null check (file_size_bytes >= 0 and file_size_bytes <= 10485760),
  extracted_text text,
  notes text,
  created_at timestamptz not null default now()
);

create index if not exists artist_assets_user_created_idx
  on public.artist_assets (user_id, created_at desc);

alter table public.artist_assets enable row level security;
-- App reads and writes this table only through authenticated server routes
-- using service_role. Keep direct browser access disabled by default.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'artist-assets',
  'artist-assets',
  false,
  10485760,
  array[
    'text/plain', 'text/markdown', 'text/csv', 'application/json',
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'audio/mpeg', 'audio/wav', 'audio/x-wav', 'audio/flac',
    'image/jpeg', 'image/png', 'image/webp'
  ]
)
on conflict (id) do nothing;
