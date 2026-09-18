-- 005_cost_columns.sql — Phase 0 cost instrumentation (per-run tokens + Rostr cost).
--
-- NOTE: 004 is reserved for the RLS-policy worker. This migration only ADDS
-- columns used by lib/cost.ts logRun() on the service_runs table.
-- All columns are additive and nullable-or-defaulted: safe to run on a table
-- that already has rows.

alter table service_runs
  add column if not exists endpoint      text        default null,  -- "/api/chat" | "/api/services/run"
  add column if not exists model         text        default null,  -- model id, e.g. "openai/gpt-4o-mini"
  add column if not exists tokens_in     integer     not null default 0,
  add column if not exists tokens_out    integer     not null default 0,
  add column if not exists rostr_cost_usd numeric(12,6) default null,
  add column if not exists mock          boolean     not null default false;

comment on column service_runs.endpoint is 'API endpoint that executed the run.';
comment on column service_runs.model is 'Model id used for the run (null for mock/Rostr-only runs).';
comment on column service_runs.tokens_in is 'Prompt/input tokens consumed.';
comment on column service_runs.tokens_out is 'Completion/output tokens produced.';
comment on column service_runs.rostr_cost_usd is 'Rostr call cost in USD (null when unknown).';
comment on column service_runs.mock is 'True when the run was an honest mock with no real execution.';

-- Query helpers for cost dashboards / reprice work (Phase 1, item 11).
create index if not exists service_runs_endpoint_idx   on service_runs (endpoint);
create index if not exists service_runs_created_at_idx on service_runs (created_at);
