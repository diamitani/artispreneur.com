-- 023 — Rostr v2 consumption ledger, run checkpoints, and usage metering.
-- Additive. Requires 007 (service_previews), 017 (rostr_runs) and
-- 018 (rostr_claim_run / rostr_settle_run). Safe to re-run.
--
-- 1. rostr_run_steps        one row per run phase (observable, resumable)
-- 2. rostr_usage_ledger     one row per executed run (tokens in/out, model,
--                           skill, user, entitlement) — feeds the CEO KPI loop
-- 0. rostr_claim_run        (replaced) fixes 018's text = uuid profile
--                           lookup that made every claim error
-- 3. rostr_claim_run_preview  consume one free preview AND claim the run in
--                           one transaction; nothing is consumed unless the
--                           claim succeeds
-- 4. rostr_settle_run       (replaced) also refunds the preview when a
--                           preview-funded run fails

-- ------------------------------------------------------------ run steps
create table if not exists public.rostr_run_steps (
  id bigint generated always as identity primary key,
  run_id uuid not null references public.rostr_runs(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  project_id text not null,
  phase text not null check (phase in (
    'reserved','entitled','claimed','model_started','model_finished',
    'verified','settled','failed')),
  detail jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists rostr_run_steps_run
  on public.rostr_run_steps(run_id, created_at);
alter table public.rostr_run_steps enable row level security;
revoke all on public.rostr_run_steps from anon, authenticated;
grant select on public.rostr_run_steps to authenticated;
drop policy if exists rostr_run_steps_read_own on public.rostr_run_steps;
create policy rostr_run_steps_read_own on public.rostr_run_steps
  for select to authenticated using (auth.uid() = user_id);

-- ---------------------------------------------------------- usage ledger
create table if not exists public.rostr_usage_ledger (
  run_id uuid primary key references public.rostr_runs(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  project_id text not null,
  skill text not null,
  model text,
  tokens_in int not null default 0 check (tokens_in >= 0),
  tokens_out int not null default 0 check (tokens_out >= 0),
  status text not null check (status in ('done','failed')),
  entitlement text not null check (entitlement in ('free','purchase','subscription','preview')),
  created_at timestamptz not null default now()
);
create index if not exists rostr_usage_ledger_user_recent
  on public.rostr_usage_ledger(user_id, created_at desc);
create index if not exists rostr_usage_ledger_recent
  on public.rostr_usage_ledger(created_at desc);
alter table public.rostr_usage_ledger enable row level security;
revoke all on public.rostr_usage_ledger from anon, authenticated;
grant select on public.rostr_usage_ledger to authenticated;
drop policy if exists rostr_usage_ledger_read_own on public.rostr_usage_ledger;
create policy rostr_usage_ledger_read_own on public.rostr_usage_ledger
  for select to authenticated using (auth.uid() = user_id);

-- ------------------------------------------ claim (018, type fix)
-- 018 compared profiles.user_id (TEXT) to a UUID, which Postgres rejects
-- ("operator does not exist: text = uuid"), so every claim errored.
-- Identical to 018 except the ::text cast.
create or replace function public.rostr_claim_run(
  p_project_id text, p_user_id uuid, p_run_id uuid
) returns jsonb language plpgsql security invoker as $$
declare claimed jsonb; reserved bigint;
        today date := (now() at time zone 'UTC')::date;
        cap bigint := 100000;
begin
  select case when tier='label' then 1000000
              when tier='all_access' then 500000 else 100000 end
  into cap from public.profiles where user_id=p_user_id::text;
  if cap is null then return jsonb_build_object('state','budget_unavailable'); end if;
  insert into public.token_budgets(user_id,budget_date,tokens_used)
    values(p_user_id,today,10000)
  on conflict(user_id,budget_date) do update
     set tokens_used=public.token_budgets.tokens_used + 10000, updated_at=now()
   where public.token_budgets.tokens_used + 10000 <= cap
  returning tokens_used into reserved;
  if reserved is null then return jsonb_build_object('state','budget_exhausted'); end if;
  update public.rostr_runs
     set record = jsonb_set(jsonb_set(record, '{status}', '"running"'::jsonb),
                '{budgetReservation}', jsonb_build_object('date',today,'tokens',10000)),
         updated_at = now()
   where id = p_run_id and user_id = p_user_id and project_id = p_project_id
     and record->>'status' = 'queued'
   returning record into claimed;
  if claimed is null then
    update public.token_budgets set tokens_used=tokens_used-10000, updated_at=now()
    where user_id=p_user_id and budget_date=today;
    return jsonb_build_object('state','already_claimed');
  end if;
  return jsonb_build_object('state','claimed','record',claimed);
end; $$;
revoke all on function public.rostr_claim_run(text,uuid,uuid) from public, anon, authenticated;
grant execute on function public.rostr_claim_run(text,uuid,uuid) to service_role;

-- ------------------------------------- atomic preview consume + claim
-- Increments service_previews only while used_count < p_quota, then claims
-- the run through rostr_claim_run. If the claim is not granted, the inner
-- block raises and the savepoint rolls back the preview AND the claim's
-- token reservation, so a refused run never burns a preview.
create or replace function public.rostr_claim_run_preview(
  p_project_id text, p_user_id uuid, p_run_id uuid,
  p_product_slug text, p_quota int
) returns jsonb language plpgsql security invoker as $$
declare used int; result jsonb; claimed jsonb;
begin
  if p_quota is null or p_quota < 1 then
    return jsonb_build_object('state','preview_exhausted');
  end if;
  begin
    insert into public.service_previews(user_id, product_slug, used_count)
      values (p_user_id::text, p_product_slug, 1)
    on conflict (user_id, product_slug) do update
       set used_count = public.service_previews.used_count + 1, updated_at = now()
     where public.service_previews.used_count < p_quota
    returning used_count into used;
    if used is null then
      return jsonb_build_object('state','preview_exhausted');
    end if;
    result := public.rostr_claim_run(p_project_id, p_user_id, p_run_id);
    if result->>'state' is distinct from 'claimed' then
      raise exception 'rostr_claim_not_granted';
    end if;
    update public.rostr_runs
       set record = jsonb_set(record, '{previewConsumed}',
             jsonb_build_object('productSlug', p_product_slug)),
           updated_at = now()
     where id = p_run_id and user_id = p_user_id and project_id = p_project_id
    returning record into claimed;
    return jsonb_build_object('state','claimed','record',claimed);
  exception when raise_exception then
    -- Savepoint rolled back: no preview consumed, no tokens reserved.
    return coalesce(result, jsonb_build_object('state','budget_unavailable'));
  end;
end; $$;
revoke all on function public.rostr_claim_run_preview(text,uuid,uuid,text,int) from public, anon, authenticated;
grant execute on function public.rostr_claim_run_preview(text,uuid,uuid,text,int) to service_role;

-- -------------------------------------- settle (018 + preview refund)
-- Identical to 018 except the final block: a failed run funded by a
-- preview gives the preview back.
create or replace function public.rostr_settle_run(
  p_project_id text, p_user_id uuid, p_run_id uuid,
  p_status text, p_task_id uuid, p_output text, p_receipt jsonb,
  p_actual_tokens int
) returns jsonb language plpgsql security invoker as $$
declare settled jsonb; reserve_date date; reserve_tokens int;
begin
  if p_status not in ('done','failed') or length(coalesce(p_output,'')) > 12000
     or p_receipt is null or p_actual_tokens < 0 or p_actual_tokens > 10000
     then raise exception 'invalid settlement'; end if;
  update public.rostr_runs
     set record = jsonb_set(
       jsonb_set(
         jsonb_set(record, '{status}', to_jsonb(p_status)),
         '{tasks}',
         (select jsonb_agg(
           case when task->>'id' = p_task_id::text then
             jsonb_set(jsonb_set(task, '{status}',
               to_jsonb(case when p_status='done' then 'done' else 'failed' end)),
               '{output}', to_jsonb(p_output))
           else task end order by ordinal)
          from jsonb_array_elements(record->'tasks') with ordinality as t(task, ordinal))),
       '{receipt}', p_receipt), updated_at = now()
   where id = p_run_id and user_id = p_user_id and project_id = p_project_id
     and record->>'status' = 'running'
     and exists (select 1 from jsonb_array_elements(record->'tasks') task
                 where task->>'id' = p_task_id::text)
   returning record into settled;
  if settled is not null then
    reserve_date := (settled->'budgetReservation'->>'date')::date;
    reserve_tokens := (settled->'budgetReservation'->>'tokens')::int;
    if reserve_date is null or reserve_tokens <> 10000 then
      raise exception 'missing budget reservation';
    end if;
    update public.token_budgets
       set tokens_used=greatest(0,tokens_used-reserve_tokens+p_actual_tokens),
           updated_at=now()
     where user_id=p_user_id and budget_date=reserve_date;
    if not found then raise exception 'budget settlement failed'; end if;
    if p_status = 'failed' and settled ? 'previewConsumed' then
      update public.service_previews
         set used_count = greatest(0, used_count - 1), updated_at = now()
       where user_id = p_user_id::text
         and product_slug = settled->'previewConsumed'->>'productSlug';
    end if;
  end if;
  return settled;
end; $$;
revoke all on function public.rostr_settle_run(text,uuid,uuid,text,uuid,text,jsonb,int) from public, anon, authenticated;
grant execute on function public.rostr_settle_run(text,uuid,uuid,text,uuid,text,jsonb,int) to service_role;
