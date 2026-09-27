-- Proposed additive migration; review against the live schema before applying.
-- This worker deliberately has no tool effects. Claim and settle are owner-bound
-- and compare the prior state inside one UPDATE, so duplicate POSTs cannot run.
create or replace function public.rostr_claim_run(
  p_project_id text, p_user_id uuid, p_run_id uuid
) returns jsonb language plpgsql security invoker as $$
declare claimed jsonb;
begin
  update public.rostr_runs
     set record = jsonb_set(record, '{status}', '"running"'::jsonb),
         updated_at = now()
   where id = p_run_id and user_id = p_user_id and project_id = p_project_id
     and record->>'status' = 'queued'
   returning record into claimed;
  return claimed;
end; $$;
revoke all on function public.rostr_claim_run(text,uuid,uuid) from public, anon, authenticated;
grant execute on function public.rostr_claim_run(text,uuid,uuid) to service_role;

create or replace function public.rostr_settle_run(
  p_project_id text, p_user_id uuid, p_run_id uuid,
  p_status text, p_task_id uuid, p_output text, p_receipt jsonb
) returns jsonb language plpgsql security invoker as $$
declare settled jsonb;
begin
  if p_status not in ('done','failed') or length(coalesce(p_output,'')) > 12000
     or p_receipt is null then raise exception 'invalid settlement'; end if;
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
  return settled;
end; $$;
revoke all on function public.rostr_settle_run(text,uuid,uuid,text,uuid,text,jsonb) from public, anon, authenticated;
grant execute on function public.rostr_settle_run(text,uuid,uuid,text,uuid,text,jsonb) to service_role;
