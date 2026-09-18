-- 006_token_budgets.sql — Per-user daily token budgets (Phase 0 endpoint hardening)
--
-- One row per (user_id, UTC date) tracking AI token consumption against the
-- daily allowance enforced by lib/budgets.ts at the top of
-- POST /api/chat and POST /api/services/run.
--
-- Access: service-role only from the API layer (the codebase's data-layer
-- pattern — callers enforce limits in code, never by trusting the browser).
-- RLS is enabled with no user-facing policies; all reads/writes go through
-- the service-role client in lib/budgets.ts. If a future worker wants
-- user-scoped direct access, add policies here (see Phase 0 item 3).
--
-- Numbering: 004/005 are reserved for the RLS and cost-logging workers.

create table if not exists public.token_budgets (
  user_id     uuid        not null references auth.users(id) on delete cascade,
  budget_date date        not null,
  tokens_used bigint      not null default 0 check (tokens_used >= 0),
  updated_at  timestamptz not null default now(),
  primary key (user_id, budget_date)
);

create index if not exists token_budgets_date_idx
  on public.token_budgets (budget_date);

alter table public.token_budgets enable row level security;
