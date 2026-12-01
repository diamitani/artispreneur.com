-- 050_agent_projects.sql
-- Agent projects: account-side projects and their chats. Until now a
-- project (a group of agent chats around one body of work: an EP rollout,
-- a tour, a press campaign) lived only in the artist's browser
-- (localStorage), so chats did not follow them between phone and laptop.
--
-- agent_projects : one row per project. The chats live in the threads jsonb
--                  column, mirroring the shape the client already uses:
--                  [{ id, title, messages: [{ role, content }], updatedAt }].
--
-- Like desks and artist_listings, the browser never touches this table
-- directly. Only server routes using service_role read and write it, so
-- RLS stays on with no policies.
--
-- Additive and idempotent.

create table if not exists public.agent_projects (
  id          uuid primary key default gen_random_uuid(),
  user_id     text not null,                 -- auth.users.id (text, matching profiles.user_id)
  name        text not null check (char_length(name) between 1 and 80),
  description text not null default '',
  threads     jsonb not null default '[]'::jsonb,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists agent_projects_user_idx
  on public.agent_projects (user_id, updated_at desc);

alter table public.agent_projects enable row level security;
