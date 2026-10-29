-- 033: Artist release dates (WS3 payment triggers, QA finding F3).
--
-- OPTIONAL / UNAPPLIED: production migrations are applied by Patrick only.
-- The release countdown ships on localStorage (the app's existing
-- profile-field pattern) and works with zero schema. This table is the
-- future server home for the same data so the countdown and the Resend
-- release nudges can follow the artist across devices. No code depends on
-- it yet; anything that reads it must fail graceful when it is absent.
--
-- RLS: enabled, service-role only (same pattern as 032).
-- Idempotent: safe to re-apply.

create table if not exists public.artist_release_dates (
  user_id     uuid        not null references auth.users(id) on delete cascade,
  title       text        not null default '',
  release_date date       not null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  primary key (user_id)
);
alter table public.artist_release_dates enable row level security;
revoke all on public.artist_release_dates from public, anon, authenticated;
grant select, insert, update, delete on public.artist_release_dates to service_role;
