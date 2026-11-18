-- Prepared only. Apply separately after backup and explicit migration approval.
-- Paid-only reservations. Never consumes subscription grants or free credits.
create table if not exists public.computer_credit_tasks (
  user_id uuid not null references auth.users(id) on delete cascade,
  task_id text not null,
  reservation_id uuid references public.credit_reservations(id),
  reserved bigint not null check (reserved > 0),
  primary key (user_id, task_id)
);
alter table public.computer_credit_tasks enable row level security;
revoke all on public.computer_credit_tasks from public, anon, authenticated;
grant all on public.computer_credit_tasks to service_role;
create or replace function public.computer_reserve_paid(p_user_id uuid, p_task_id text, p_credits bigint)
returns jsonb language plpgsql security invoker as $$
declare w public.credit_wallets; t public.computer_credit_tasks; rid uuid;
begin
  if p_user_id is null or p_task_id is null or p_task_id !~ '^[a-zA-Z0-9_-]{8,100}$' or p_credits is null or p_credits < 1 or p_credits > 100000 then
    raise exception 'invalid computer reservation';
  end if;
  insert into public.computer_credit_tasks(user_id,task_id,reserved) values(p_user_id,p_task_id,p_credits) on conflict do nothing;
  select * into t from public.computer_credit_tasks where user_id=p_user_id and task_id=p_task_id for update;
  if t.reserved <> p_credits then raise exception 'task quote changed'; end if;
  -- A repeated start must NOT get permission to launch another provider run.
  if t.reservation_id is not null then return jsonb_build_object('allowed',false,'reason','duplicate_task'); end if;
  select * into w from public.credit_wallets where user_id=p_user_id for update;
  if not found or w.paid_credits < p_credits then
    return jsonb_build_object('allowed',false,'reason','insufficient_paid_credits');
  end if;
  update public.credit_wallets set paid_credits=paid_credits-p_credits, updated_at=now() where user_id=p_user_id;
  insert into public.credit_reservations(user_id,pool_day,from_plan,from_free,from_paid,model)
    values(p_user_id,(now() at time zone 'UTC')::date,0,0,p_credits,'computer:e2b-hobby-2cpu-4gib-v1') returning id into rid;
  update public.computer_credit_tasks set reservation_id=rid where user_id=p_user_id and task_id=p_task_id;
  return jsonb_build_object('allowed',true,'reservation_id',rid);
end; $$;
create or replace function public.computer_settle_paid(p_user_id uuid,p_reservation_id uuid,p_charge bigint,p_cost_usd numeric)
returns jsonb language plpgsql security invoker as $$
declare r public.credit_reservations;
begin
  select * into r from public.credit_reservations where id=p_reservation_id and user_id=p_user_id for update;
  if not found or not exists(select 1 from public.computer_credit_tasks where reservation_id=p_reservation_id and user_id=p_user_id) then raise exception 'unknown computer reservation'; end if;
  if p_charge is null or p_charge < 0 or p_cost_usd is null or p_cost_usd < 0 or p_cost_usd::text in ('NaN','Infinity','-Infinity') or p_charge > r.from_paid or r.from_plan <> 0 or r.from_free <> 0 then raise exception 'invalid computer settlement'; end if;
  if p_charge <> ceil(p_cost_usd / 0.70 / 0.01) then raise exception 'computer price mismatch'; end if;
  return public.credits_settle(p_user_id,p_reservation_id,p_charge,p_cost_usd,'computer:e2b-hobby-2cpu-4gib-v1');
end; $$;
revoke all on function public.computer_reserve_paid(uuid,text,bigint) from public,anon,authenticated;
revoke all on function public.computer_settle_paid(uuid,uuid,bigint,numeric) from public,anon,authenticated;
grant execute on function public.computer_reserve_paid(uuid,text,bigint) to service_role;
grant execute on function public.computer_settle_paid(uuid,uuid,bigint,numeric) to service_role;
