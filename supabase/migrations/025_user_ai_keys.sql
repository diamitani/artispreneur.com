-- Encrypted keys: no browser/client role can read even ciphertext.
-- Providers widened to google/openai/xai to match lib/ai/user-key.ts validProvider (2026-10-24).
create table if not exists public.user_ai_keys (
 user_id uuid primary key references auth.users(id) on delete cascade,
 provider text not null check (provider in ('google','openai','xai')),
 ciphertext text not null,
 updated_at timestamptz not null default now()
);
alter table public.user_ai_keys enable row level security;
revoke all on public.user_ai_keys from public, anon, authenticated;
grant select, insert, update, delete on public.user_ai_keys to service_role;

-- BYOK claims use the same atomic run CAS but no Artispreneur token budget.
create or replace function public.rostr_claim_run_byok(p_project_id text,p_user_id uuid,p_run_id uuid)
returns jsonb language plpgsql security invoker as $$
declare claimed jsonb;
begin
 update public.rostr_runs set record=jsonb_set(jsonb_set(record,'{status}','"running"'::jsonb),'{byok}','true'::jsonb),updated_at=now()
 where id=p_run_id and user_id=p_user_id and project_id=p_project_id and record->>'status'='queued'
 returning record into claimed;
 if claimed is null then return jsonb_build_object('state','already_claimed'); end if;
 return jsonb_build_object('state','claimed','record',claimed);
end; $$;
revoke all on function public.rostr_claim_run_byok(text,uuid,uuid) from public,anon,authenticated;
grant execute on function public.rostr_claim_run_byok(text,uuid,uuid) to service_role;

create or replace function public.rostr_settle_run_byok(p_project_id text,p_user_id uuid,p_run_id uuid,p_status text,p_task_id uuid,p_output text,p_receipt jsonb)
returns jsonb language plpgsql security invoker as $$
declare settled jsonb;
begin
 if p_status not in ('done','failed') then raise exception 'invalid status'; end if;
 update public.rostr_runs set record=jsonb_set(jsonb_set(jsonb_set(record,'{status}',to_jsonb(p_status)), '{tasks}',
  (select jsonb_agg(case when task->>'id'=p_task_id::text then jsonb_set(jsonb_set(task,'{status}',to_jsonb(p_status)),'{output}',to_jsonb(p_output)) else task end order by ordinal)
  from jsonb_array_elements(record->'tasks') with ordinality as t(task,ordinal))),'{receipt}',p_receipt),updated_at=now()
 where id=p_run_id and user_id=p_user_id and project_id=p_project_id and record->>'status'='running' and record->>'byok'='true'
 and exists (select 1 from jsonb_array_elements(record->'tasks') task where task->>'id'=p_task_id::text)
 returning record into settled;
 return settled;
end; $$;
revoke all on function public.rostr_settle_run_byok(text,uuid,uuid,text,uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.rostr_settle_run_byok(text,uuid,uuid,text,uuid,text,jsonb) to service_role;

create table if not exists public.user_ai_subscriptions (
 user_id uuid primary key references auth.users(id) on delete cascade,
 plan text not null check (plan in ('ai-regular','ai-unlimited')),
 status text not null,
 stripe_subscription_id text unique not null,
 stripe_customer_id text,
 stripe_created bigint not null default 0,
 updated_at timestamptz not null default now()
);
alter table public.user_ai_subscriptions enable row level security;
revoke all on public.user_ai_subscriptions from public,anon,authenticated;
grant select,insert,update,delete on public.user_ai_subscriptions to service_role;

-- Atomic chat allowance, zero model spend without a paid entitlement.
create or replace function public.ai_reserve_tokens(p_user_id uuid,p_tokens int,p_cap int)
returns boolean language plpgsql security invoker as $$
declare used bigint; today date:=(now() at time zone 'UTC')::date;
begin
 if p_tokens<1 or p_cap<1 or p_tokens>p_cap then return false; end if;
 insert into public.token_budgets(user_id,budget_date,tokens_used) values(p_user_id,today,p_tokens)
 on conflict(user_id,budget_date) do update set tokens_used=token_budgets.tokens_used+p_tokens,updated_at=now()
 where token_budgets.tokens_used+p_tokens<=p_cap returning tokens_used into used;
 return used is not null;
end; $$;
revoke all on function public.ai_reserve_tokens(uuid,int,int) from public,anon,authenticated;
grant execute on function public.ai_reserve_tokens(uuid,int,int) to service_role;

create or replace function public.rostr_claim_run_paid_ai(
  p_project_id text, p_user_id uuid, p_run_id uuid
) returns jsonb language plpgsql security invoker as $$
declare claimed jsonb; reserved bigint;
        today date := (now() at time zone 'UTC')::date;
        cap bigint := 100000;
begin
  select case when tier='label' then 1000000
              when tier='all_access' then 500000 else 100000 end
  into cap from public.profiles where user_id=p_user_id::text;
  select case when plan='ai-unlimited' then 5000000 else 500000 end into reserved
    from public.user_ai_subscriptions where user_id=p_user_id and status in ('active','trialing');
  if reserved is not null then cap:=reserved; reserved:=null;
  elsif cap=100000 then return jsonb_build_object('state','budget_exhausted'); end if;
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
revoke all on function public.rostr_claim_run_paid_ai(text,uuid,uuid) from public, anon, authenticated;
grant execute on function public.rostr_claim_run_paid_ai(text,uuid,uuid) to service_role;

-- Atomically keep newer subscription ownership. A delayed old cancellation
-- cannot overwrite a replacement subscription's active entitlement.
create or replace function public.ai_sync_subscription(p_user_id uuid,p_plan text,p_status text,p_subscription_id text,p_customer_id text,p_created bigint)
returns void language plpgsql security invoker as $$
begin
 insert into public.user_ai_subscriptions(user_id,plan,status,stripe_subscription_id,stripe_customer_id,stripe_created)
 values(p_user_id,p_plan,p_status,p_subscription_id,p_customer_id,p_created)
 on conflict(user_id) do update set plan=excluded.plan,status=excluded.status,
 stripe_subscription_id=excluded.stripe_subscription_id,stripe_customer_id=excluded.stripe_customer_id,
 stripe_created=excluded.stripe_created,updated_at=now()
 where user_ai_subscriptions.stripe_subscription_id=excluded.stripe_subscription_id
 or user_ai_subscriptions.stripe_created<excluded.stripe_created;
end; $$;
revoke all on function public.ai_sync_subscription(uuid,text,text,text,text,bigint) from public,anon,authenticated;
grant execute on function public.ai_sync_subscription(uuid,text,text,text,text,bigint) to service_role;

create or replace function public.ai_settle_tokens(p_user_id uuid,p_delta bigint)
returns void language plpgsql security invoker as $$
begin
 update public.token_budgets set tokens_used=greatest(0,tokens_used+p_delta),updated_at=now()
 where user_id=p_user_id and budget_date=(now() at time zone 'UTC')::date;
end; $$;
revoke all on function public.ai_settle_tokens(uuid,bigint) from public,anon,authenticated;
grant execute on function public.ai_settle_tokens(uuid,bigint) to service_role;
