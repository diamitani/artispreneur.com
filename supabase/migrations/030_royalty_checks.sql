-- 030_royalty_checks.sql
-- Free Royalty Health Check (/royalty-check), run by hand first (docs/29-label-os-review.md, 4.1).
--
-- An artist sends their songs and what they're registered with. The page shows an instant
-- self-check; the operator then looks each song up in the free public databases (PRO
-- repertoire search, The MLC, SoundExchange), records what was found, and emails a report.
--
-- royalty_checks : one row per request. `songs` is what the artist sent, `self_check` is the
--                  instant result they saw, `findings` is what the operator found per song.
--                  `estimated_gap_usd`, `status` and `paid` feed the go / no-go gate.
--
-- Like the rest of the app, only server routes using service_role touch this table:
-- RLS on, no policies. We never store tax numbers, bank details or portal passwords.
-- Idempotent.

create table if not exists public.royalty_checks (
  id                 uuid primary key default gen_random_uuid(),
  email              text not null check (length(email) between 3 and 254),
  user_id            text,                         -- auth.users.id when they were signed in
  artist_name        text not null check (length(artist_name) between 1 and 120),
  legal_name         text,
  country            text,
  pro                text not null check (pro in ('none', 'ascap', 'bmi', 'sesac', 'gmr', 'other', 'unsure')),
  publisher          text,                         -- 'none', 'self', or the admin/publisher name
  distributor        text,
  mlc                text not null check (mlc in ('yes', 'no', 'unsure')),
  soundexchange      text not null check (soundexchange in ('yes', 'no', 'unsure')),
  splits             text not null check (splits in ('all', 'some', 'none', 'solo')),
  listeners          text not null check (listeners in ('under-1k', '1k-5k', '5k-50k', '50k-250k', 'over-250k', 'unsure')),
  songs              jsonb not null default '[]'::jsonb,
  self_check         jsonb not null default '[]'::jsonb,
  findings           jsonb not null default '[]'::jsonb,
  estimated_gap_usd  numeric(12, 2) check (estimated_gap_usd is null or estimated_gap_usd >= 0),
  status             text not null default 'new' check (status in ('new', 'in_review', 'report_sent', 'closed')),
  paid               boolean not null default false,
  notes              text,
  source             text,                         -- where they started: home, official, audit, direct...
  report_sent_at     timestamptz,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

create index if not exists royalty_checks_created_idx on public.royalty_checks (created_at desc);
create index if not exists royalty_checks_status_idx on public.royalty_checks (status, created_at desc);
create index if not exists royalty_checks_email_idx on public.royalty_checks (lower(email));

alter table public.royalty_checks enable row level security;

comment on table public.royalty_checks is
  'Free Royalty Health Check requests, the operator''s per-song findings, and gate numbers. Service role only.';
