-- 014_artist_workspaces.sql - account-backed private EPKs and project workspace.
-- Additive and rerunnable. No legacy browser data is changed by this migration.
-- API routes use the service role after resolving the authenticated user.

create table if not exists public.epk_packages (
  user_id uuid not null references auth.users(id) on delete cascade,
  id text not null check (length(id) between 1 and 120),
  package jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);
create index if not exists epk_packages_user_created_idx
  on public.epk_packages(user_id, created_at desc);
alter table public.epk_packages enable row level security;
revoke all on public.epk_packages from anon, authenticated;
comment on table public.epk_packages is 'Private EPK kits, accessed by owner through authenticated server APIs only.';

create table if not exists public.project_workspaces (
  user_id uuid primary key references auth.users(id) on delete cascade,
  tasks jsonb not null default '[]'::jsonb,
  agent_setup jsonb,
  revision integer not null default 1 check (revision > 0),
  updated_at timestamptz not null default now()
);
alter table public.project_workspaces enable row level security;
revoke all on public.project_workspaces from anon, authenticated;
comment on table public.project_workspaces is 'Private project tasks and optional agent setup, accessed by owner through authenticated server APIs only.';
