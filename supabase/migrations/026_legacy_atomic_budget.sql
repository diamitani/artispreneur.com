-- Apply before deploying the legacy accounting repair. Service-role access only.
create table public.legacy_token_reservations (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 budget_date date not null,
 reserved bigint not null check(reserved>=0),
 actual bigint check(actual>=0),
 settled_at timestamptz,
 created_at timestamptz not null default now()
);
alter table public.legacy_token_reservations enable row level security;
revoke all on public.legacy_token_reservations from public,anon,authenticated;
grant all on public.legacy_token_reservations to service_role;
create function public.legacy_reserve_tokens(p_user_id uuid,p_tokens bigint,p_cap bigint)
returns jsonb language plpgsql security invoker as $$
declare used bigint; rid uuid; today date:=(now() at time zone 'UTC')::date;
begin
 if p_tokens is null or p_cap is null or p_tokens<0 or p_cap<0 then raise exception 'invalid budget'; end if;
 insert into public.token_budgets(user_id,budget_date,tokens_used) values(p_user_id,today,0)
 on conflict(user_id,budget_date) do nothing;
 select tokens_used into used from public.token_budgets where user_id=p_user_id and budget_date=today for update;
 if used>p_cap or p_tokens>p_cap-used then return jsonb_build_object('allowed',false,'used',used); end if;
 update public.token_budgets set tokens_used=tokens_used+p_tokens,updated_at=now() where user_id=p_user_id and budget_date=today;
 insert into public.legacy_token_reservations(user_id,budget_date,reserved) values(p_user_id,today,p_tokens) returning id into rid;
 return jsonb_build_object('allowed',true,'used',used+p_tokens,'reservation_id',rid);
end; $$;
create function public.legacy_settle_tokens(p_user_id uuid,p_reservation_id uuid,p_actual bigint)
returns void language plpgsql security invoker as $$
declare receipt public.legacy_token_reservations;
begin
 if p_actual is null or p_actual<0 then raise exception 'invalid settlement'; end if;
 select * into receipt from public.legacy_token_reservations where id=p_reservation_id and user_id=p_user_id for update;
 if not found or receipt.settled_at is not null then return; end if;
 update public.token_budgets set tokens_used=greatest(0,tokens_used-receipt.reserved+p_actual),updated_at=now()
 where user_id=p_user_id and budget_date=receipt.budget_date;
 if not found then raise exception 'budget missing'; end if;
 update public.legacy_token_reservations set actual=p_actual,settled_at=now() where id=p_reservation_id;
end; $$;
revoke all on function public.legacy_reserve_tokens(uuid,bigint,bigint) from public,anon,authenticated;
revoke all on function public.legacy_settle_tokens(uuid,uuid,bigint) from public,anon,authenticated;
grant execute on function public.legacy_reserve_tokens(uuid,bigint,bigint) to service_role;
grant execute on function public.legacy_settle_tokens(uuid,uuid,bigint) to service_role;
