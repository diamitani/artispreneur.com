-- 028: Credit wallet. Prepaid AI credits so every model call is paid for
-- before it runs. 1 credit = $0.01 of list price; runs are charged at the
-- real Vercel AI Gateway cost times the margin set in lib/credits/pricing.ts.
--
-- Three buckets, spent in this order:
--   plan  credits included with All-Access / Label, topped up monthly
--   free  one-time starter grant; spend capped globally per UTC day
--   paid  credit packs bought through Stripe
--
-- Service-role access only. Idempotent: safe to re-apply.

create table if not exists public.credit_wallets (
  user_id uuid primary key references auth.users(id) on delete cascade,
  plan_credits bigint not null default 0 check (plan_credits >= 0),
  free_credits bigint not null default 0 check (free_credits >= 0),
  paid_credits bigint not null default 0 check (paid_credits >= 0),
  updated_at timestamptz not null default now()
);

create table if not exists public.credit_ledger (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  bucket text not null check (bucket in ('plan','free','paid')),
  delta bigint not null,
  reason text not null check (reason in ('starter_grant','plan_grant','purchase','usage','refund','adjustment')),
  ref text,
  cost_usd numeric(12,6),
  model text,
  created_at timestamptz not null default now()
);
create index if not exists credit_ledger_user_recent on public.credit_ledger (user_id, created_at desc);
-- A grant or purchase with the same ref (Stripe session id, grant key) lands once.
create unique index if not exists credit_ledger_grant_once
  on public.credit_ledger (reason, ref) where reason in ('starter_grant','plan_grant','purchase');

create table if not exists public.credit_reservations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  pool_day date not null,
  from_plan bigint not null check (from_plan >= 0),
  from_free bigint not null check (from_free >= 0),
  from_paid bigint not null check (from_paid >= 0),
  charged bigint check (charged >= 0),
  cost_usd numeric(12,6),
  model text,
  settled_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists credit_reservations_open on public.credit_reservations (user_id) where settled_at is null;

-- Global cap on free-credit spend per UTC day, so a sign-up spike can't run up the gateway bill.
create table if not exists public.credit_free_pool (
  pool_day date primary key,
  spent bigint not null default 0 check (spent >= 0)
);

alter table public.credit_wallets enable row level security;
alter table public.credit_ledger enable row level security;
alter table public.credit_reservations enable row level security;
alter table public.credit_free_pool enable row level security;
revoke all on public.credit_wallets, public.credit_ledger, public.credit_reservations, public.credit_free_pool from public, anon, authenticated;
grant all on public.credit_wallets, public.credit_ledger, public.credit_reservations, public.credit_free_pool to service_role;

-- Grant credits once per (reason, ref). For plan grants, tops the plan bucket
-- up to p_credits instead of adding, so unused monthly credits don't stack.
create or replace function public.credits_grant(
  p_user_id uuid, p_bucket text, p_credits bigint, p_reason text, p_ref text
) returns jsonb language plpgsql security invoker as $$
declare w public.credit_wallets; d bigint; lid bigint;
begin
  if p_user_id is null or p_credits is null or p_credits < 0 or p_ref is null or length(p_ref) = 0
     or p_bucket not in ('plan','free','paid')
     or p_reason not in ('starter_grant','plan_grant','purchase') then
    raise exception 'invalid credit grant';
  end if;
  insert into public.credit_wallets(user_id) values (p_user_id) on conflict (user_id) do nothing;
  select * into w from public.credit_wallets where user_id = p_user_id for update;
  d := case when p_reason = 'plan_grant' then greatest(0, p_credits - w.plan_credits) else p_credits end;
  insert into public.credit_ledger(user_id, bucket, delta, reason, ref)
  values (p_user_id, p_bucket, d, p_reason, p_ref)
  on conflict (reason, ref) where reason in ('starter_grant','plan_grant','purchase') do nothing
  returning id into lid;
  if lid is null then
    return jsonb_build_object('granted', false, 'credits', 0);
  end if;
  update public.credit_wallets set
    plan_credits = plan_credits + case when p_bucket = 'plan' then d else 0 end,
    free_credits = free_credits + case when p_bucket = 'free' then d else 0 end,
    paid_credits = paid_credits + case when p_bucket = 'paid' then d else 0 end,
    updated_at = now()
  where user_id = p_user_id;
  return jsonb_build_object('granted', true, 'credits', d);
end; $$;

-- Reserve between p_min and p_max credits before a run. Takes plan, then free
-- (within today's global free pool), then paid. Denies if fewer than p_min
-- are spendable; reason says whether buying credits would help.
create or replace function public.credits_reserve(
  p_user_id uuid, p_min bigint, p_max bigint, p_free_pool_cap bigint
) returns jsonb language plpgsql security invoker as $$
declare w public.credit_wallets; pool_spent bigint; today date := (now() at time zone 'UTC')::date;
  free_ok bigint; spendable bigint; want bigint; t_plan bigint; t_free bigint; t_paid bigint; rid uuid;
begin
  if p_user_id is null or p_min is null or p_max is null or p_free_pool_cap is null
     or p_min < 1 or p_max < p_min or p_free_pool_cap < 0 then
    raise exception 'invalid credit reservation';
  end if;
  insert into public.credit_wallets(user_id) values (p_user_id) on conflict (user_id) do nothing;
  select * into w from public.credit_wallets where user_id = p_user_id for update;
  insert into public.credit_free_pool(pool_day) values (today) on conflict (pool_day) do nothing;
  select spent into pool_spent from public.credit_free_pool where pool_day = today for update;
  free_ok := least(w.free_credits, greatest(0, p_free_pool_cap - pool_spent));
  spendable := w.plan_credits + free_ok + w.paid_credits;
  if spendable < p_min then
    return jsonb_build_object(
      'allowed', false,
      'reason', case when w.free_credits > free_ok and w.plan_credits + w.free_credits + w.paid_credits >= p_min
                     then 'free_pool_exhausted' else 'insufficient_credits' end,
      'balance', w.plan_credits + w.free_credits + w.paid_credits);
  end if;
  want := least(p_max, spendable);
  t_plan := least(w.plan_credits, want);
  t_free := least(free_ok, want - t_plan);
  t_paid := want - t_plan - t_free;
  update public.credit_wallets set
    plan_credits = plan_credits - t_plan, free_credits = free_credits - t_free,
    paid_credits = paid_credits - t_paid, updated_at = now()
  where user_id = p_user_id;
  update public.credit_free_pool set spent = spent + t_free where pool_day = today;
  insert into public.credit_reservations(user_id, pool_day, from_plan, from_free, from_paid)
  values (p_user_id, today, t_plan, t_free, t_paid) returning id into rid;
  return jsonb_build_object('allowed', true, 'reservation_id', rid, 'reserved', want,
    'balance', w.plan_credits + w.free_credits + w.paid_credits - want);
end; $$;

-- Settle a reservation at the real charge. Refunds the unused part (paid
-- first, since it was taken last). If the run cost more than reserved, takes
-- the extra from what's left, never below zero. Settling twice is a no-op.
create or replace function public.credits_settle(
  p_user_id uuid, p_reservation_id uuid, p_charge bigint, p_cost_usd numeric, p_model text
) returns jsonb language plpgsql security invoker as $$
declare r public.credit_reservations; w public.credit_wallets; reserved bigint; refund bigint;
  back_paid bigint; back_free bigint; back_plan bigint; extra bigint; x_plan bigint; x_free bigint; x_paid bigint;
  u_plan bigint; u_free bigint; u_paid bigint;
begin
  if p_charge is null or p_charge < 0 then raise exception 'invalid credit settlement'; end if;
  select * into r from public.credit_reservations where id = p_reservation_id and user_id = p_user_id for update;
  if not found or r.settled_at is not null then
    return jsonb_build_object('settled', false);
  end if;
  select * into w from public.credit_wallets where user_id = p_user_id for update;
  reserved := r.from_plan + r.from_free + r.from_paid;
  x_plan := 0; x_free := 0; x_paid := 0;
  if p_charge <= reserved then
    refund := reserved - p_charge;
    back_paid := least(r.from_paid, refund);
    back_free := least(r.from_free, refund - back_paid);
    back_plan := refund - back_paid - back_free;
    update public.credit_wallets set
      paid_credits = paid_credits + back_paid, free_credits = free_credits + back_free,
      plan_credits = plan_credits + back_plan, updated_at = now()
    where user_id = p_user_id;
    update public.credit_free_pool set spent = greatest(0, spent - back_free) where pool_day = r.pool_day;
    u_plan := r.from_plan - back_plan; u_free := r.from_free - back_free; u_paid := r.from_paid - back_paid;
  else
    -- Overrun: no free-pool credits here, so a free account can't overspend the pool.
    extra := p_charge - reserved;
    x_plan := least(w.plan_credits, extra);
    x_paid := least(w.paid_credits, extra - x_plan);
    update public.credit_wallets set
      plan_credits = plan_credits - x_plan, paid_credits = paid_credits - x_paid, updated_at = now()
    where user_id = p_user_id;
    u_plan := r.from_plan + x_plan; u_free := r.from_free; u_paid := r.from_paid + x_paid;
  end if;
  insert into public.credit_ledger(user_id, bucket, delta, reason, ref, cost_usd, model)
  select p_user_id, b, -amt, 'usage', p_reservation_id::text, p_cost_usd, p_model
  from (values ('plan', u_plan), ('free', u_free), ('paid', u_paid)) as v(b, amt)
  where amt > 0;
  update public.credit_reservations set charged = u_plan + u_free + u_paid, cost_usd = p_cost_usd,
    model = p_model, settled_at = now()
  where id = p_reservation_id;
  return jsonb_build_object('settled', true, 'charged', u_plan + u_free + u_paid,
    'uncovered', greatest(0, p_charge - (u_plan + u_free + u_paid)));
end; $$;

revoke all on function public.credits_grant(uuid, text, bigint, text, text) from public, anon, authenticated;
revoke all on function public.credits_reserve(uuid, bigint, bigint, bigint) from public, anon, authenticated;
revoke all on function public.credits_settle(uuid, uuid, bigint, numeric, text) from public, anon, authenticated;
grant execute on function public.credits_grant(uuid, text, bigint, text, text) to service_role;
grant execute on function public.credits_reserve(uuid, bigint, bigint, bigint) to service_role;
grant execute on function public.credits_settle(uuid, uuid, bigint, numeric, text) to service_role;
