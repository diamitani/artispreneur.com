-- 037_tool_installations.sql
-- Workspace tool installations: which Artist Shop tools (skills) a member
-- has armed their workspace with. UNAPPLIED until activation is approved
-- (same hand-applied posture as 031/032/036).
-- Additive, idempotent. Service-role only, mirroring 030/032/036:
-- RLS enabled, grants revoked from anon/authenticated.
-- user_id is text to match profiles.user_id.

create table if not exists public.tool_installations (
  user_id text not null,
  skill_slug text not null check (length(skill_slug) between 1 and 120),
  installed_at timestamptz not null default now(),
  last_used_at timestamptz,
  primary key (user_id, skill_slug)
);
create index if not exists tool_installations_user_idx on public.tool_installations (user_id, installed_at desc);

alter table public.tool_installations enable row level security;
revoke all on public.tool_installations from public, anon, authenticated;
grant all on public.tool_installations to service_role;

comment on table public.tool_installations is 'Artist Shop tools the member installed into their workspace. One row per user+skill. Service role only.';
