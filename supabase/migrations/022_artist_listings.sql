-- 022_artist_listings.sql
-- Public artist directory (/artists) + claimable listings.
--
-- artist_listings : one row per public artist page (/artists/<slug>).
--   status = 'claimed'   -> owned by a signed-in user (owner_user_id), who edits it
--                           from /app/profile.
--   status = 'unclaimed' -> imported by the operator; anyone can request to claim it.
-- artist_claims   : a user's request to take over an unclaimed listing.
--
-- Like the rest of the app, the browser never touches these tables directly.
-- Only server routes using service_role read/write them, so RLS stays on with
-- no policies. `contact_email` is private (used only to auto-verify a claim)
-- and is never returned by the public data layer.

create table if not exists public.artist_listings (
  id             uuid primary key default gen_random_uuid(),
  slug           text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name           text not null,
  genre          text,
  city           text,
  bio            text,
  image_url      text,
  website_url    text,
  booking_email  text,                       -- public, owner-controlled "Book" button
  contact_email  text,                       -- PRIVATE, from imports; auto-approves a matching claim
  links          jsonb not null default '{}'::jsonb,  -- instagram, tiktok, youtube, spotify, apple, soundcloud
  status         text not null default 'unclaimed' check (status in ('unclaimed', 'claimed')),
  owner_user_id  text,                       -- auth.users.id (text, matching profiles.user_id)
  is_published   boolean not null default true,
  source         text not null default 'user' check (source in ('user', 'import')),
  claimed_at     timestamptz,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  constraint artist_listings_owner_matches_status
    check ((status = 'claimed') = (owner_user_id is not null))
);

-- One public page per user: this is what makes "Edit profile" route to a single page.
create unique index if not exists artist_listings_owner_idx
  on public.artist_listings (owner_user_id) where owner_user_id is not null;
create index if not exists artist_listings_published_idx
  on public.artist_listings (is_published, name);
create index if not exists artist_listings_contact_email_idx
  on public.artist_listings (lower(contact_email)) where contact_email is not null;

alter table public.artist_listings enable row level security;

create table if not exists public.artist_claims (
  id           uuid primary key default gen_random_uuid(),
  listing_id   uuid not null references public.artist_listings(id) on delete cascade,
  user_id      text not null,
  email        text,
  message      text,                          -- "how can we verify you're this artist?"
  status       text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at   timestamptz not null default now(),
  reviewed_at  timestamptz
);

-- A user can have only one open request per listing.
create unique index if not exists artist_claims_one_pending_idx
  on public.artist_claims (listing_id, user_id) where status = 'pending';
create index if not exists artist_claims_status_idx
  on public.artist_claims (status, created_at desc);

alter table public.artist_claims enable row level security;
