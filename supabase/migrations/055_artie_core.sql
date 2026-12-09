-- 055_artie_core.sql
-- Artie harness core tables (Dec 2026 archive plan, phase 1).
-- Pure adds: CREATE TABLE IF NOT EXISTS only, nothing existing is touched.
--
-- The approved plan listed 10 tables. Four already exist in substance, so
-- they are reused instead of duplicated:
--   conversations -> agent_threads
--   messages      -> agent_messages
--   documents     -> agent_files
--   contacts      -> contacts
-- This migration adds the six that were genuinely missing.

-- ---------------------------------------------------------------------------
-- artist_memory: durable per-artist facts the agent learns and reuses.
create table if not exists public.artist_memory (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  kind text not null default 'fact',        -- fact | preference | decision | relationship
  key text not null,
  value jsonb not null,
  source text,                              -- where the fact came from
  confidence numeric,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, kind, key)
);

-- ---------------------------------------------------------------------------
-- agent_skills: registry of skills the agent can run.
create table if not exists public.agent_skills (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text,
  version text,
  spec jsonb,                               -- inputs, steps, outputs
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- agent_runs: one execution of a skill or workflow (trace level above
-- agent_actions, which stays the per-tool-call record).
create table if not exists public.agent_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid,
  skill_id uuid references public.agent_skills (id) on delete set null,
  thread_id uuid references public.agent_threads (id) on delete set null,
  status text not null default 'queued',    -- queued | running | succeeded | failed | canceled
  input jsonb,
  output jsonb,
  error text,
  started_at timestamptz,
  finished_at timestamptz,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- agent_jobs: scheduled / background jobs (cron-style or one-shot).
create table if not exists public.agent_jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid,
  kind text not null,
  payload jsonb,
  run_at timestamptz not null default now(),
  cron text,                                -- set for recurring jobs
  status text not null default 'pending',   -- pending | running | done | failed | canceled
  attempts integer not null default 0,
  last_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- connections: third-party integration connections per artist
-- (provider tokens live in vault/encrypted storage; this is metadata only).
create table if not exists public.connections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  provider text not null,                   -- spotify | gmail | buffer | ...
  account_label text,
  scopes text[],
  status text not null default 'active',    -- active | revoked | expired | error
  metadata jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, provider, account_label)
);

-- ---------------------------------------------------------------------------
-- ledger: credit / usage ledger for the agent economy (append-only).
create table if not exists public.ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  entry_type text not null,                 -- charge | refund | grant | adjustment
  amount numeric not null,
  currency text not null default 'credits',
  ref_type text,                            -- run | job | subscription | ...
  ref_id uuid,
  note text,
  balance_after numeric,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Row-level security, matching the rest of the harness tables.

alter table public.artist_memory enable row level security;
alter table public.agent_skills enable row level security;
alter table public.agent_runs enable row level security;
alter table public.agent_jobs enable row level security;
alter table public.connections enable row level security;
alter table public.ledger enable row level security;

-- artist_memory: owner only
drop policy if exists artist_memory_owner on public.artist_memory;
create policy artist_memory_owner on public.artist_memory
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- agent_skills: readable by any signed-in artist, writable by service role
drop policy if exists agent_skills_read on public.agent_skills;
create policy agent_skills_read on public.agent_skills
  for select using (auth.role() = 'authenticated');

-- agent_runs: owner only
drop policy if exists agent_runs_owner on public.agent_runs;
create policy agent_runs_owner on public.agent_runs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- agent_jobs: owner only
drop policy if exists agent_jobs_owner on public.agent_jobs;
create policy agent_jobs_owner on public.agent_jobs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- connections: owner only
drop policy if exists connections_owner on public.connections;
create policy connections_owner on public.connections
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ledger: owner read-only (writes go through service role)
drop policy if exists ledger_owner_read on public.ledger;
create policy ledger_owner_read on public.ledger
  for select using (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- Helpful indexes.
create index if not exists artist_memory_user_idx on public.artist_memory (user_id);
create index if not exists agent_runs_user_idx on public.agent_runs (user_id);
create index if not exists agent_runs_thread_idx on public.agent_runs (thread_id);
create index if not exists agent_jobs_due_idx on public.agent_jobs (status, run_at);
create index if not exists connections_user_idx on public.connections (user_id);
create index if not exists ledger_user_idx on public.ledger (user_id, created_at);
