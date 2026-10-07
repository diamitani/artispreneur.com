-- 026: artist_submissions — every opportunity an artist applies to:
-- festivals, showcases, contests, playlist and blog submissions, grants,
-- sync briefs. Part of the label's system of record, next to contacts (021)
-- and the agent action log (023).
--
-- Purely additive: no existing table is changed. Idempotent.
-- Access model matches 021: RLS on, NO policies, no browser access. Only
-- authenticated server routes (service role) read and write, and every query
-- is scoped to the signed-in user's id in code.
--
-- Run once in the Supabase SQL editor.

create table if not exists public.artist_submissions (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  title text not null check (char_length(title) between 1 and 160),
  kind text not null default 'other' check (kind in (
    'festival', 'showcase', 'contest', 'playlist', 'blog', 'radio', 'grant', 'sync', 'other'
  )),
  url text check (url is null or char_length(url) <= 500),
  deadline date,
  -- Entry fee in cents (null = free or unknown). Never charged by Artispreneur.
  fee_cents integer check (fee_cents is null or fee_cents between 0 and 1000000),
  status text not null default 'idea' check (status in (
    'idea', 'preparing', 'submitted', 'accepted', 'declined', 'withdrawn'
  )),
  submitted_at timestamptz,
  notes text check (notes is null or char_length(notes) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists artist_submissions_user_idx
  on public.artist_submissions (user_id, updated_at desc);

create index if not exists artist_submissions_deadline_idx
  on public.artist_submissions (user_id, deadline)
  where deadline is not null;

alter table public.artist_submissions enable row level security;
revoke all on public.artist_submissions from anon, authenticated;

comment on table public.artist_submissions is
  'Per-artist submissions tracker (festivals, contests, playlists, grants, sync). Server-only (service role); every query is scoped by user_id in code.';
