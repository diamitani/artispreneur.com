-- EIN setup, per artist: who started, who says they have it, and when.
-- The number itself is never stored here. An artist may keep it encrypted in
-- Vault through the secure form; this table only holds that token and last 4.
create table if not exists public.artist_ein (
  user_id      uuid primary key references auth.users(id) on delete cascade,
  status       text not null default 'started' check (status in ('started', 'done')),
  started_at   timestamptz not null default now(),
  completed_at timestamptz,
  source       text,
  ein_token    text references public.sensitive_tokens(token) on delete set null,
  ein_last4    text check (ein_last4 ~ '^[0-9]{4}$'),
  updated_at   timestamptz not null default now(),
  constraint artist_ein_done_has_time check (status <> 'done' or completed_at is not null)
);
alter table public.artist_ein enable row level security;
revoke all on public.artist_ein from public, anon, authenticated;
grant all on public.artist_ein to service_role;
comment on table public.artist_ein is 'EIN progress per artist, self-reported. Service role only.';

-- Signed-in artists who already ticked EIN on /official.
insert into public.artist_ein (user_id, status, started_at, completed_at, source)
select u.id, 'done', min(j.created_at), min(m.completed_at), 'official'
from public.official_milestones m
join public.official_journeys j on j.journey_id = m.journey_id
join auth.users u on u.id::text = j.user_id
where m.step = 'ein'
group by u.id
on conflict (user_id) do nothing;
