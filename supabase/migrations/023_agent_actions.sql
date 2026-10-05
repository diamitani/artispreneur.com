-- 023: agent_actions — the approval queue and log for things the agent does
-- through an artist's connected apps (send an email, post, create an event...).
--
-- Reading (checking an inbox, a calendar) runs right away and is not stored.
-- Anything that sends, posts, changes or deletes is stored here as `pending`
-- and only runs after the artist presses Approve. The row then records what
-- happened (`done` / `failed`), so there is a full history of every outward
-- action taken on the artist's behalf.
--
-- Purely additive: no existing table is changed. Idempotent.
-- Access model matches 021_artist_contacts: RLS on, NO policies, no browser
-- access. Only authenticated server routes (service role) read and write, and
-- every query is scoped to the signed-in user's id in code.
--
-- Run once in the Supabase SQL editor.

create table if not exists public.agent_actions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  -- Composio action slug, e.g. GMAIL_SEND_EMAIL, and its app, e.g. gmail.
  tool_slug text not null check (char_length(tool_slug) between 3 and 120),
  toolkit_slug text not null check (char_length(toolkit_slug) between 2 and 60),
  -- Plain-language line the artist approves, e.g. "Email Chicago venue booker".
  summary text not null check (char_length(summary) between 1 and 300),
  arguments jsonb not null default '{}'::jsonb,
  status text not null default 'pending' check (status in (
    'pending', 'running', 'done', 'failed', 'cancelled', 'expired'
  )),
  result jsonb,
  error text check (error is null or char_length(error) <= 1000),
  -- Optional CRM link: a sent pitch moves this contact to "pitched".
  contact_id uuid references public.artist_contacts (id) on delete set null,
  -- Which team asked for it (null = Artie's main chat).
  desk_id uuid references public.desks (id) on delete set null,
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  completed_at timestamptz
);

create index if not exists agent_actions_user_idx
  on public.agent_actions (user_id, created_at desc);

create index if not exists agent_actions_pending_idx
  on public.agent_actions (user_id, created_at desc)
  where status = 'pending';

alter table public.agent_actions enable row level security;
revoke all on public.agent_actions from anon, authenticated;

comment on table public.agent_actions is
  'Approval queue + history of agent actions through connected apps. Server-only (service role); every query is scoped by user_id in code.';
