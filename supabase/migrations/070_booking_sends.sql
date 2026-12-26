-- 070: booking_sends: one row per email in an artist's venue outreach sequence.
-- The unique (contact_id, step) pair stops the same step going out twice.
-- Server-only: RLS on, no policies; routes scope by user_id.
create table if not exists public.booking_sends (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  contact_id uuid not null references public.artist_contacts (id) on delete cascade,
  step smallint not null check (step between 1 and 3),
  channel text not null check (channel in ('mailbox', 'self')),
  to_address text not null check (char_length(to_address) <= 320),
  subject text not null check (char_length(subject) <= 200),
  sent_at timestamptz not null default now(),
  unique (contact_id, step)
);
create index if not exists booking_sends_user_idx on public.booking_sends (user_id, sent_at desc);
alter table public.booking_sends enable row level security;
revoke all on public.booking_sends from anon, authenticated;
