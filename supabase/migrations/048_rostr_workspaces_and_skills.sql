-- 027_rostr_workspaces_and_skills.sql
-- Multi-workspace (Independent + Enterprise/Agency) & ROSTR Runtime Skill Activation/Registration.
-- Additive and rerunnable. API routes validate verified Supabase user_id and enforce ownership.

create table if not exists public.rostr_workspaces (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (length(name) between 1 and 120),
  mode text not null default 'independent' check (mode in ('independent', 'enterprise')),
  artist_name text,
  roster_seats integer not null default 1 check (roster_seats >= 1 and roster_seats <= 500),
  tasks jsonb not null default '[]'::jsonb,
  active_skills jsonb not null default '[]'::jsonb,
  metadata jsonb not null default '{}'::jsonb,
  revision integer not null default 1 check (revision > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists rostr_workspaces_user_updated_idx
  on public.rostr_workspaces(user_id, updated_at desc);

alter table public.rostr_workspaces enable row level security;
revoke all on public.rostr_workspaces from anon, authenticated;
grant select on public.rostr_workspaces to authenticated;
drop policy if exists rostr_workspaces_read_own on public.rostr_workspaces;
create policy rostr_workspaces_read_own on public.rostr_workspaces
  for select to authenticated using (auth.uid() = user_id);

create table if not exists public.rostr_registered_skills (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  workspace_id uuid references public.rostr_workspaces(id) on delete cascade,
  slug text not null check (slug ~ '^[a-z0-9][a-z0-9-]{1,79}$'),
  name text not null check (length(name) between 2 and 120),
  desk text not null default 'main',
  category text not null default 'Custom',
  tagline text not null default '',
  playbook text not null,
  deliverables jsonb not null default '[]'::jsonb,
  steps jsonb not null default '[]'::jsonb,
  guardrails jsonb not null default '[]'::jsonb,
  tools jsonb not null default '[]'::jsonb,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, slug)
);

create index if not exists rostr_registered_skills_user_idx
  on public.rostr_registered_skills(user_id, active);

alter table public.rostr_registered_skills enable row level security;
revoke all on public.rostr_registered_skills from anon, authenticated;
grant select on public.rostr_registered_skills to authenticated;
drop policy if exists rostr_registered_skills_read_own on public.rostr_registered_skills;
create policy rostr_registered_skills_read_own on public.rostr_registered_skills
  for select to authenticated using (auth.uid() = user_id);
