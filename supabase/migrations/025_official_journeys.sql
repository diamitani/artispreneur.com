-- 025_official_journeys.sql
-- "Get Official" funnel (/official): EIN -> optional LLC/corp -> business bank -> PRO -> claim tracks.
--
-- Works with NO account. The browser makes a random journey id and keeps it on the device;
-- an email (optional) and a signed-in user id get attached to the same journey later.
--
-- official_journeys   : one row per person/device going through the flow.
-- official_milestones : one row per (journey, step) the artist says they finished.
--                       The primary key makes counts = distinct artists, not clicks.
-- official_clicks     : every tracked outbound click (/go/<partner>), for partner + affiliate reporting.
--
-- Like the rest of the app, only server routes using service_role touch these tables:
-- RLS on, no policies. We never store an EIN, SSN or any tax number.
-- Idempotent.

create table if not exists public.official_journeys (
  journey_id   text primary key check (journey_id ~ '^[A-Za-z0-9-]{8,64}$'),
  email        text,
  user_id      text,                       -- auth.users.id when they were signed in
  path         text check (path in ('sole-prop', 'company')),
  state_code   text,
  artist_name  text,
  source       text,                       -- where they started: home, intake, app-home, direct...
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index if not exists official_journeys_email_idx on public.official_journeys (lower(email)) where email is not null;
create index if not exists official_journeys_user_idx on public.official_journeys (user_id) where user_id is not null;
create index if not exists official_journeys_created_idx on public.official_journeys (created_at desc);

alter table public.official_journeys enable row level security;

create table if not exists public.official_milestones (
  journey_id   text not null references public.official_journeys (journey_id) on delete cascade,
  step         text not null check (step in ('entity', 'ein', 'bank', 'pro', 'claim')),
  partner      text,                       -- which service they used, if they told us
  completed_at timestamptz not null default now(),
  primary key (journey_id, step)
);

create index if not exists official_milestones_step_idx on public.official_milestones (step, completed_at desc);

alter table public.official_milestones enable row level security;

create table if not exists public.official_clicks (
  id           uuid primary key default gen_random_uuid(),
  journey_id   text,
  partner      text not null,
  step         text,
  created_at   timestamptz not null default now()
);

create index if not exists official_clicks_partner_idx on public.official_clicks (partner, created_at desc);

alter table public.official_clicks enable row level security;

comment on table public.official_journeys is
  'Get Official funnel: anonymous-first journeys (EIN, LLC, bank, PRO, claim tracks). Service role only.';
comment on table public.official_milestones is
  'Self-reported completed steps, one per journey per step. Count rows = artists helped.';
comment on table public.official_clicks is
  'Tracked outbound clicks from /go/<partner> (IRS, state offices, PROs, partners).';
