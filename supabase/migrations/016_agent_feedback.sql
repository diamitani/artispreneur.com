-- 016_agent_feedback.sql
-- Small, privacy-bounded product feedback loop for V2 prioritization.

create table if not exists public.agent_feedback (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  sentiment text not null check (sentiment in ('positive', 'negative')),
  response_excerpt text not null check (char_length(response_excerpt) <= 4000),
  page_path text not null default '/app' check (char_length(page_path) <= 200),
  created_at timestamptz not null default now()
);

create index if not exists agent_feedback_created_idx
  on public.agent_feedback (created_at desc);

alter table public.agent_feedback enable row level security;
-- App writes feedback only through an authenticated server route. Direct
-- browser access is intentionally disabled so no artist can read another's feedback.
