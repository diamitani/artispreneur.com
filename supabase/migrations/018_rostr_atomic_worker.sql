-- Proposed additive migration; review against the live schema before applying.
-- This worker deliberately has no tool effects. Claim and settle are owner-bound
-- and compare the prior state inside one UPDATE, so duplicate POSTs cannot run.
-- Claim and reserve 10,000 tokens per run in one transaction; settlement
-- replaces that reservation with measured usage; settlement rejects usage over
-- 10,000 tokens for this run.
-- The daily cap is separate: 100,000 for free, 500,000 for All-Access,
-- or 1,000,000 for Label, determined from the user's profiles.tier.
-- Other chat/service endpoints keep their existing budget paths.
create or replace function public.rostr_claim_run(
  p_project_id text, p_user_id uuid, p_run_id uuid
) returns jsonb language plpgsql security invoker as $$
declare claimed jsonb; reserved bigint;
        today date := (now() at time zone 'UTC')::date;
        cap bigint := 100000;
begin
  select case when tier='label' then 1000000
              when tier='all_access' then 500000 else 100000 end
  into cap from public.profiles where user_id=p_user_id;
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
  end if;
  return settled;
end; $$;
revoke all on function public.rostr_settle_run(text,uuid,uuid,text,uuid,text,jsonb,int) from public, anon, authenticated;
grant execute on function public.rostr_settle_run(text,uuid,uuid,text,uuid,text,jsonb,int) to service_role;
