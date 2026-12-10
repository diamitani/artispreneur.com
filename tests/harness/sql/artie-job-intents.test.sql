do $$
declare
  u uuid := '11111111-aaaa-4111-8111-111111111111';
  v uuid := '22222222-aaaa-4222-8222-222222222222';
  req uuid := '33333333-aaaa-4333-8333-333333333333';
  j text := 'job_' || repeat('a', 32);
  h text := repeat('b', 64);
  first jsonb; duplicate jsonb; conflict jsonb; refused jsonb;
begin
  insert into auth.users(id) values (u), (v);
  insert into public.credit_wallets(user_id,plan_credits,free_credits) values (u,10,25),(v,0,25);
  first := public.artie_reserve_job_intent(u,req,j,h,3,now()+interval '1 minute');
  duplicate := public.artie_reserve_job_intent(u,req,j,h,3,now()+interval '1 minute');
  conflict := public.artie_reserve_job_intent(u,req,j,repeat('c',64),3,now()+interval '1 minute');
  refused := public.artie_reserve_job_intent(v,req,'job_'||repeat('c',32),h,3,now()+interval '1 minute');
  if (first->>'repeat')::boolean is distinct from false or (duplicate->>'repeat')::boolean is distinct from true
     or conflict->>'reason' <> 'conflict' or (refused->>'allowed')::boolean is distinct from false then raise exception 'intent gates failed'; end if;
  if (select plan_credits from public.credit_wallets where user_id=u) <> 7 then raise exception 'duplicate reserve'; end if;
  if (select count(*) from public.credit_reservations where user_id=u) <> 1 then raise exception 'wrong reservation count'; end if;
  if (select count(*) from public.artie_open_job_intents()) <> 0 then raise exception 'premature reconciliation'; end if;
  update public.artie_job_intents set enqueue_by=now()-interval '10 minutes' where user_id=u;
  if (select count(*) from public.artie_open_job_intents()) <> 1 then raise exception 'lost open intent'; end if;
  perform public.credits_settle(u,(first->>'reservation_id')::uuid,0,0,'fixture');
  perform public.credits_settle(u,(first->>'reservation_id')::uuid,1,0.002,'fixture');
  if (select plan_credits from public.credit_wallets where user_id=u) <> 10 then raise exception 'release/settle not idempotent'; end if;
  if (select count(*) from public.artie_open_job_intents()) <> 0 then raise exception 'settled intent still open'; end if;
end $$;
