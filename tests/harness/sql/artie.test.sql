-- Assertions for the Ask Artie migrations (030+). Run by tests/harness/artie-sql.test.sh.
insert into auth.users(id) values ('11111111-1111-4111-8111-111111111111') on conflict do nothing;

-- 030 agent_proposals
insert into public.agent_proposals(user_id, action, payload, digest, summary, turn_id, expires_at)
values ('11111111-1111-4111-8111-111111111111', 'add_roadmap_step', '{"title":"x"}', repeat('a', 64), 'I''ll add x.', 'turn-0001', now() + interval '30 minutes');
do $$ begin
  begin
    insert into public.agent_proposals(user_id, action, payload, digest, summary, turn_id, expires_at)
    values ('11111111-1111-4111-8111-111111111111', 'add_roadmap_step', '{}', 'short', 's', 'turn-0001', now());
    raise exception 'bad digest accepted';
  exception when check_violation then null; end;
end $$;
do $$ begin
  if has_table_privilege('anon', 'public.agent_proposals', 'select') or has_table_privilege('authenticated', 'public.agent_proposals', 'select') then
    raise exception 'agent_proposals readable by browser roles';
  end if;
  if not (select relrowsecurity from pg_class where oid = 'public.agent_proposals'::regclass) then raise exception 'RLS off'; end if;
end $$;
select 'PASS 030 agent_proposals: constraints, RLS, service-role only';

-- 031 chat_message_usage: exactly the limit, refunds give one back, never below zero
do $$
declare r record; i int;
begin
  for i in 1..7 loop
    select * into r from public.chat_reserve_message('11111111-1111-4111-8111-111111111111', 7);
    if not r.allowed or r.used_count <> i then raise exception 'message % not allowed (used %)', i, r.used_count; end if;
  end loop;
  select * into r from public.chat_reserve_message('11111111-1111-4111-8111-111111111111', 7);
  if r.allowed or r.used_count <> 7 then raise exception '8th message allowed'; end if;
  perform public.chat_refund_message('11111111-1111-4111-8111-111111111111', r.usage_day);
  select * into r from public.chat_reserve_message('11111111-1111-4111-8111-111111111111', 7);
  if not r.allowed or r.used_count <> 7 then raise exception 'refund did not free a message'; end if;
  for i in 1..10 loop perform public.chat_refund_message('11111111-1111-4111-8111-111111111111', r.usage_day); end loop;
  if (select used from public.chat_message_usage where user_id = '11111111-1111-4111-8111-111111111111') <> 0 then raise exception 'refund went below zero'; end if;
  if has_function_privilege('authenticated', 'public.chat_reserve_message(uuid,int)', 'execute')
     or has_function_privilege('anon', 'public.chat_refund_message(uuid,date)', 'execute')
     or has_table_privilege('authenticated', 'public.chat_message_usage', 'select') then
    raise exception 'browser roles can reach the message counter';
  end if;
end $$;
select 'PASS 031 chat_message_usage: 7 allowed, 8th refused, refunds, floor at zero, service-role only';
