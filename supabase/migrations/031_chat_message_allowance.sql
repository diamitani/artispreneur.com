-- 031: Free-plan Ask Artie message allowance (lib/agent/usage-server.ts).
-- One row per (user, UTC day). A message is reserved before the model runs
-- and refunded if the request fails, so only answered messages count.
-- Service-role access only. Idempotent: safe to re-apply.

create table if not exists public.chat_message_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  usage_date date not null,
  used int not null default 0 check (used >= 0),
  updated_at timestamptz not null default now(),
  primary key (user_id, usage_date)
);
alter table public.chat_message_usage enable row level security;
revoke all on public.chat_message_usage from public, anon, authenticated;
grant all on public.chat_message_usage to service_role;

-- Atomically take one message if today's count is under p_limit.
create or replace function public.chat_reserve_message(p_user_id uuid, p_limit int)
returns table (allowed boolean, used_count int, usage_day date)
language plpgsql security definer set search_path = public as $$
declare
  d date := (now() at time zone 'utc')::date;
  n int;
begin
  if p_limit is null or p_limit < 0 then raise exception 'invalid limit'; end if;
  insert into chat_message_usage (user_id, usage_date) values (p_user_id, d) on conflict do nothing;
  update chat_message_usage u set used = u.used + 1, updated_at = now()
    where u.user_id = p_user_id and u.usage_date = d and u.used < p_limit
    returning u.used into n;
  if n is not null then
    return query select true, n, d;
  else
    select u.used into n from chat_message_usage u where u.user_id = p_user_id and u.usage_date = d;
    return query select false, coalesce(n, 0), d;
  end if;
end $$;

-- Give back a message taken on p_day (the request failed). Never below zero.
create or replace function public.chat_refund_message(p_user_id uuid, p_day date)
returns void
language sql security definer set search_path = public as $$
  update chat_message_usage set used = greatest(used - 1, 0), updated_at = now()
  where user_id = p_user_id and usage_date = p_day;
$$;

revoke execute on function public.chat_reserve_message(uuid, int) from public, anon, authenticated;
revoke execute on function public.chat_refund_message(uuid, date) from public, anon, authenticated;
grant execute on function public.chat_reserve_message(uuid, int) to service_role;
grant execute on function public.chat_refund_message(uuid, date) to service_role;
