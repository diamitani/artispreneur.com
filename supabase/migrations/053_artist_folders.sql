-- 053: Sections (folders) for Contracts and Files.
--
-- Lets an artist organize their contracts and files into their own sections
-- ("Business", "Music", "Touring"...), HubSpot-style. Two pieces:
--   1. artist_folders   one table for both areas ('contracts' | 'files').
--   2. folder_id        a nullable column on artist_contracts, chat_attachments
--                       and agent_files. Deleting a section never deletes the
--                       items in it: they fall back to "Unfiled".
--
-- Purely additive and idempotent: no existing column or table is changed.
-- Access model matches 024 / 043 / 044: RLS on, NO policies, grants revoked
-- from anon and authenticated. Only authenticated server routes (service
-- role) read and write, and every query is scoped to the signed-in user.
--
-- The app keeps working before this is applied: pages show an empty
-- "sections aren't set up yet" state and the lists load without sections.
-- Production migrations are applied by Patrick, in the Supabase SQL editor.

create table if not exists public.artist_folders (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  area text not null check (area in ('contracts', 'files')),
  name text not null check (char_length(name) between 1 and 60),
  color text not null default 'slate' check (color in (
    'slate', 'red', 'gold', 'green', 'plum', 'navy', 'bronze', 'teal'
  )),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- One section name per artist per area, ignoring case ("Music" == "music").
create unique index if not exists artist_folders_name_idx
  on public.artist_folders (user_id, area, lower(name));

create index if not exists artist_folders_user_idx
  on public.artist_folders (user_id, area, created_at);

alter table public.artist_folders enable row level security;
revoke all on public.artist_folders from anon, authenticated;

comment on table public.artist_folders is
  'Artist-made sections for Contracts and Files. Server-only (service role); every query is scoped by user_id in the API route.';

-- Which section an item sits in. NULL = Unfiled.
--
-- Each table is only touched if it exists, so this runs on any database no
-- matter which earlier migrations have been applied:
--   artist_contracts  -> 024_artist_vault_contracts.sql
--   chat_attachments  -> 043_chat_attachments.sql
--   agent_files       -> 044_agent_files.sql
-- A table that isn't there yet is skipped with a notice. Apply its migration,
-- then run this file again (it is idempotent) to add the column to it.
do $$
declare
  t text;
begin
  foreach t in array array['artist_contracts', 'chat_attachments', 'agent_files'] loop
    if to_regclass(format('public.%I', t)) is null then
      raise notice '053: skipped public.% (not created yet). Apply its migration, then run 053 again.', t;
      continue;
    end if;
    execute format(
      'alter table public.%I add column if not exists folder_id uuid references public.artist_folders (id) on delete set null',
      t
    );
    execute format(
      'create index if not exists %I on public.%I (folder_id) where folder_id is not null',
      t || '_folder_idx', t
    );
  end loop;
end $$;
