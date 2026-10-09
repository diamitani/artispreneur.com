-- Run after 025_user_ai_keys.sql. Review against the live DB first.
alter table public.user_ai_keys drop constraint if exists user_ai_keys_provider_check;
alter table public.user_ai_keys add constraint user_ai_keys_provider_check
 check (provider in ('google','openai','xai'));

create table public.agent_starter_limits (
 bucket text not null,
 period text not null,
 used int not null default 0,
 primary key(bucket,period)
);
alter table public.agent_starter_limits enable row level security;
revoke all on public.agent_starter_limits from public,anon,authenticated;
grant select,insert,update,delete on public.agent_starter_limits to service_role;

-- All reservations serialize so parallel requests cannot overrun a cap.
-- Do not refund failed/aborted requests: provider usage may be unknown.
create or replace function public.agent_claim_starter(p_user_id uuid)
returns boolean language plpgsql security invoker as $$
declare d text:=to_char(now() at time zone 'UTC','YYYY-MM-DD');
 m text:=to_char(now() at time zone 'UTC','YYYY-MM-DD HH24:MI');
 n int;
begin
 if p_user_id is null then return false; end if;
 perform pg_advisory_xact_lock(83619127);
 select used into n from public.agent_starter_limits
 where bucket='user:'||p_user_id::text and period=d;
 if coalesce(n,0)>=5 then return false; end if;
 select used into n from public.agent_starter_limits
 where bucket='global-day' and period=d;
 if coalesce(n,0)>=50 then return false; end if;
 select used into n from public.agent_starter_limits
 where bucket='global-minute' and period=m;
 if coalesce(n,0)>=2 then return false; end if;
 insert into public.agent_starter_limits(bucket,period,used) values
 ('user:'||p_user_id::text,d,1),('global-day',d,1),('global-minute',m,1)
 on conflict(bucket,period) do update set used=agent_starter_limits.used+1;
 return true;
end; $$;
revoke all on function public.agent_claim_starter(uuid) from public,anon,authenticated;
grant execute on function public.agent_claim_starter(uuid) to service_role;
