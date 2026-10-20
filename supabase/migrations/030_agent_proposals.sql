-- 030: Pending agent writes awaiting the artist's "yes" (lib/agent/proposals.ts).
-- A proposal is created in one chat turn and can only be claimed in a later
-- one. Service-role access only. Idempotent: safe to re-apply.

create table if not exists public.agent_proposals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  action text not null check (char_length(action) between 3 and 60),
  payload jsonb not null,
  digest text not null check (char_length(digest) = 64),
  summary text not null check (char_length(summary) <= 300),
  turn_id text not null check (char_length(turn_id) between 8 and 64),
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists agent_proposals_pending on public.agent_proposals (user_id, digest, created_at desc) where used_at is null;

alter table public.agent_proposals enable row level security;
revoke all on public.agent_proposals from public, anon, authenticated;
grant all on public.agent_proposals to service_role;
