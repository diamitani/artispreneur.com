-- 019: global rate-limit buckets (game plan 4.2 item 1).
--
-- Replaces the per-instance in-memory token buckets in lib/rate-limit.ts.
-- Tokens are consumed atomically through the consume_rate_limit_bucket RPC,
-- so every Vercel serverless instance enforces the same limits.
--
-- The app keeps its in-memory limiter as a fallback: if this migration has
-- not been applied yet (or Supabase is unreachable), lib/rate-limit.ts falls
-- back to per-instance buckets instead of failing closed.

create table if not exists public.rate_limit_buckets (
  key        text primary key,
  tokens     double precision not null,
  updated_at timestamptz not null default now()
);

alter table public.rate_limit_buckets enable row level security;
-- No policies: only the service role and the SECURITY DEFINER function below
-- may read/write this table.

create or replace function public.consume_rate_limit_bucket(
  p_key text,
  p_capacity double precision,
  p_refill_per_second double precision
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_now        timestamptz := now();
  v_tokens     double precision;
  v_updated    timestamptz;
  v_current    double precision;
  v_allowed    boolean;
  v_remaining  integer := 0;
  v_retry_after integer := 0;
begin
  -- First use starts with a full bucket.
  insert into public.rate_limit_buckets (key, tokens, updated_at)
  values (p_key, p_capacity, v_now)
  on conflict (key) do nothing;

  -- Lock the row so concurrent consumers serialize on this key.
  select tokens, updated_at into v_tokens, v_updated
  from public.rate_limit_buckets
  where key = p_key
  for update;

  -- Refill based on elapsed time, capped at capacity (token bucket).
  v_current := least(
    p_capacity,
    v_tokens + extract(epoch from (v_now - v_updated)) * p_refill_per_second
  );

  if v_current >= 1 then
    v_allowed := true;
    v_current := v_current - 1;
    v_remaining := floor(v_current)::integer;
  else
    v_allowed := false;
    v_retry_after := greatest(ceil((1 - v_current) / p_refill_per_second), 1)::integer;
  end if;

  update public.rate_limit_buckets
  set tokens = v_current, updated_at = v_now
  where key = p_key;

  return jsonb_build_object(
    'allowed', v_allowed,
    'remaining', v_remaining,
    'retry_after_seconds', v_retry_after,
    'limit', p_capacity::integer
  );
end;
$$;

-- Only the service role (used server-side by the API routes) may execute it.
revoke all on function public.consume_rate_limit_bucket(text, double precision, double precision) from public, anon, authenticated;
grant execute on function public.consume_rate_limit_bucket(text, double precision, double precision) to service_role;
