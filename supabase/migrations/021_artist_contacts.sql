-- 021: artist_contacts — each artist's private mini CRM.
--
-- The people an artist is pursuing: bookers, press, curators, collaborators.
-- Purely additive: no existing table is changed. Idempotent.
--
-- Access model matches 015_artist_assets: RLS on, NO policies, no anon/browser
-- access. Only authenticated server routes (service role) read and write this
-- table, and every query is scoped to the signed-in user's id in code.

create table if not exists public.artist_contacts (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  name text not null check (char_length(name) between 1 and 120),
  role text not null default 'other' check (role in (
    'booker', 'press', 'curator', 'label', 'collaborator', 'other'
  )),
  email text check (email is null or char_length(email) <= 200),
  url text check (url is null or char_length(url) <= 500),
  stage text not null default 'to_contact' check (stage in (
    'to_contact', 'pitched', 'replied', 'won', 'dead'
  )),
  notes text check (notes is null or char_length(notes) <= 2000),
  next_follow_up date,
  last_contacted_at timestamptz,
  -- Optional link back to the industry directory row this came from.
  directory_listing_id uuid references public.directory_listings (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists artist_contacts_user_idx
  on public.artist_contacts (user_id, updated_at desc);

create index if not exists artist_contacts_user_followup_idx
  on public.artist_contacts (user_id, next_follow_up)
  where next_follow_up is not null;

alter table public.artist_contacts enable row level security;
revoke all on public.artist_contacts from anon, authenticated;

comment on table public.artist_contacts is
  'Per-artist mini CRM. Server-only (service role); every query is scoped by user_id in the API route.';
