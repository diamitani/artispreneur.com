-- 062: Artist context engine — a per-artist session log Artie reads before
-- every run and can search across past chats and runs.
--
-- Modeled on Patrick's ContextEngine skill (CACHE / RETRIEVE / QUERY):
--   CACHE     one row per finished chat turn or Artie run (append-only)
--   RETRIEVE  the newest rows are the "context flash" loaded into each run
--   QUERY     full-text search over what the artist said and what was done
--
-- Rows are deterministic records, never model-written summaries: the
-- artist's own words, what ran, what was delivered, and whether it worked.
-- Isolation: every row belongs to one user AND one artist workspace; reads
-- always filter on both. RLS keeps each account to its own rows. Artists can
-- delete rows (Settings > Memory); nobody can edit them.
--
-- Additive only. Nothing reads this table until ARTIE_CONTEXT_ENGINE=on.

create table if not exists public.artist_sessions (
  id             uuid        primary key default gen_random_uuid(),
  user_id        uuid        not null references auth.users (id) on delete cascade,
  workspace_id   text        not null check (char_length(workspace_id) between 1 and 120),
  source         text        not null check (source in ('chat', 'artie_run')),
  ref_id         text        check (ref_id is null or char_length(ref_id) <= 120),
  summary        text        not null check (char_length(summary) between 1 and 300),
  artist_said    text        not null default '' check (char_length(artist_said) <= 2000),
  reply_excerpt  text        not null default '' check (char_length(reply_excerpt) <= 2000),
  result         text        not null default 'ok' check (result in ('ok', 'failed')),
  what_worked    text[]      not null default '{}' check (cardinality(what_worked) <= 10),
  what_failed    text[]      not null default '{}' check (cardinality(what_failed) <= 10),
  tags           text[]      not null default '{}' check (cardinality(tags) <= 12),
  created_at     timestamptz not null default now(),
  search         tsvector    generated always as (
    setweight(to_tsvector('english'::regconfig, coalesce(artist_said, '')), 'A') ||
    setweight(to_tsvector('english'::regconfig, coalesce(summary, '')), 'B') ||
    setweight(to_tsvector('english'::regconfig, coalesce(reply_excerpt, '')), 'C')
  ) stored
);

create index if not exists artist_sessions_scope_idx
  on public.artist_sessions (user_id, workspace_id, created_at desc);
create index if not exists artist_sessions_search_idx
  on public.artist_sessions using gin (search);

alter table public.artist_sessions enable row level security;

-- Owner reads, adds and deletes their own rows. No update policy: the log is
-- append-only, so a correction is a new row, as in ContextEngine.
drop policy if exists artist_sessions_owner_select on public.artist_sessions;
create policy artist_sessions_owner_select on public.artist_sessions
  for select using ((select auth.uid()) = user_id);

drop policy if exists artist_sessions_owner_insert on public.artist_sessions;
create policy artist_sessions_owner_insert on public.artist_sessions
  for insert with check ((select auth.uid()) = user_id);

drop policy if exists artist_sessions_owner_delete on public.artist_sessions;
create policy artist_sessions_owner_delete on public.artist_sessions
  for delete using ((select auth.uid()) = user_id);

revoke update on public.artist_sessions from anon, authenticated;
revoke all on public.artist_sessions from anon;

comment on table public.artist_sessions is
  'Artist context engine: append-only per-artist (user + workspace) log of chat turns and Artie runs. Deterministic records, artist-deletable. See lib/agent/context-engine.ts.';
