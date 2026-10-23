-- 036_label_roster.sql
-- WS9-C: Label OS roster workspace. UNAPPLIED (Patrick applies by hand).
-- Additive, idempotent. Service-role posture mirroring 030/032:
-- RLS enabled, grants revoked from anon/authenticated, service_role only.
-- User ids are text to match profiles.user_id and catalog_tracks.user_id.

create table if not exists public.label_workspaces (
  id uuid primary key default gen_random_uuid(),
  owner_user_id text not null,
  name text not null check (length(name) between 1 and 160),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists label_workspaces_owner_idx on public.label_workspaces (owner_user_id);

create table if not exists public.roster_members (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.label_workspaces(id) on delete cascade,
  artist_user_id text not null,
  role text not null default 'artist' check (role in ('owner','manager','viewer','artist')),
  status text not null default 'invited' check (status in ('invited','active','removed')),
  invited_email text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, artist_user_id)
);
create index if not exists roster_members_workspace_idx on public.roster_members (workspace_id, status);
create index if not exists roster_members_artist_idx on public.roster_members (artist_user_id);

alter table public.label_workspaces enable row level security;
alter table public.roster_members enable row level security;
revoke all on public.label_workspaces, public.roster_members from public, anon, authenticated;
grant all on public.label_workspaces, public.roster_members to service_role;

comment on table public.label_workspaces is 'WS9 Label OS workspaces. Seats are read from profiles.subscription_seats. Service role only.';
comment on table public.roster_members is 'WS9 roster membership linking a workspace to artist user ids. Service role only.';
