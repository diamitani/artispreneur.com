-- Assertions for 028_credit_wallet.sql. Run by tests/harness/credits-sql.test.sh.
create or replace function pg_temp.check(ok boolean, label text) returns void language plpgsql as $$
begin if not ok then raise exception 'FAIL %', label; end if; raise notice 'PASS %', label; end $$;
create or replace function pg_temp.bal(u uuid) returns bigint language sql as $$
  select coalesce((select plan_credits + free_credits + paid_credits from public.credit_wallets where user_id = u), 0) $$;

insert into auth.users(id) values
  ('00000000-0000-0000-0000-00000000000a'), ('00000000-0000-0000-0000-00000000000b'),
  ('00000000-0000-0000-0000-00000000000c');

do $$
declare a uuid := '00000000-0000-0000-0000-00000000000a'; b uuid := '00000000-0000-0000-0000-00000000000b';
  c uuid := '00000000-0000-0000-0000-00000000000c'; r jsonb; rid uuid; w public.credit_wallets;
begin
  -- 1 starter grant lands once
  r := public.credits_grant(a, 'free', 100, 'starter_grant', 'starter:' || a);
  perform pg_temp.check((r->>'granted')::boolean and pg_temp.bal(a) = 100, '1 starter grant lands');
  r := public.credits_grant(a, 'free', 100, 'starter_grant', 'starter:' || a);
  perform pg_temp.check(not (r->>'granted')::boolean and pg_temp.bal(a) = 100, '1b replayed starter grant is a no-op');

  -- 2 purchase is idempotent per Stripe session
  perform public.credits_grant(a, 'paid', 500, 'purchase', 'cs_test_1');
  perform public.credits_grant(a, 'paid', 500, 'purchase', 'cs_test_1');
  perform pg_temp.check(pg_temp.bal(a) = 600, '2 duplicate purchase webhook grants once');

  -- 3 plan grant tops up instead of stacking
  perform public.credits_grant(a, 'plan', 1000, 'plan_grant', 'plan:a:2026-10');
  perform pg_temp.check((select plan_credits from public.credit_wallets where user_id = a) = 1000, '3 plan grant tops up to 1000');

  -- 4 reservation spends plan first, then free, then paid
  r := public.credits_reserve(a, 1, 1050, 100000);
  rid := (r->>'reservation_id')::uuid;
  select * into w from public.credit_wallets where user_id = a;
  perform pg_temp.check((r->>'allowed')::boolean and w.plan_credits = 0 and w.free_credits = 50 and w.paid_credits = 500,
    '4 reserve takes plan, then free, then paid');

  -- 5 settle below reservation refunds paid first, then free
  r := public.credits_settle(a, rid, 1010, 0.003367, 'openai/gpt-4o-mini');
  select * into w from public.credit_wallets where user_id = a;
  perform pg_temp.check((r->>'charged')::bigint = 1010 and w.free_credits = 90 and w.paid_credits = 500 and w.plan_credits = 0,
    '5 settle refunds the unused part to free before plan');
  r := public.credits_settle(a, rid, 0, 0, 'x');
  perform pg_temp.check(not (r->>'settled')::boolean and pg_temp.bal(a) = 590, '5b settling twice is a no-op');
  perform pg_temp.check((select -sum(delta) from public.credit_ledger where user_id = a and reason = 'usage') = 1010,
    '5c usage ledger matches the charge');

  -- 6 user with nothing is denied with insufficient_credits
  r := public.credits_reserve(b, 3, 40, 100000);
  perform pg_temp.check(not (r->>'allowed')::boolean and r->>'reason' = 'insufficient_credits', '6 empty wallet is denied');

  -- 7 global free pool caps free spend; paid credits still work
  perform public.credits_grant(b, 'free', 100, 'starter_grant', 'starter:' || b);
  delete from public.credit_free_pool;
  r := public.credits_reserve(b, 3, 40, 10);  -- pool allows 10 free credits today
  perform pg_temp.check((r->>'allowed')::boolean and (r->>'reserved')::bigint = 10, '7 reserve is limited by the free pool');
  r := public.credits_reserve(b, 3, 40, 10);
  perform pg_temp.check(not (r->>'allowed')::boolean and r->>'reason' = 'free_pool_exhausted', '7b exhausted pool says so');
  perform public.credits_grant(b, 'paid', 50, 'purchase', 'cs_test_b');
  r := public.credits_reserve(b, 3, 40, 10);
  perform pg_temp.check((r->>'allowed')::boolean and (r->>'reserved')::bigint = 40, '7c paid credits work when the pool is empty');

  -- 8 overrun takes the extra from plan/paid, never free, never below zero
  perform public.credits_grant(c, 'paid', 20, 'purchase', 'cs_test_c');
  r := public.credits_reserve(c, 3, 10, 100000);
  rid := (r->>'reservation_id')::uuid;
  r := public.credits_settle(c, rid, 50, 0.16, 'x');
  perform pg_temp.check((r->>'charged')::bigint = 20 and (r->>'uncovered')::bigint = 30 and pg_temp.bal(c) = 0,
    '8 overrun charges what is left and reports the uncovered rest');

  -- 9 invalid input is rejected
  begin
    perform public.credits_reserve(c, 0, 10, 100);
    raise exception 'FAIL 9 accepted p_min = 0';
  exception when raise_exception then
    if sqlerrm like 'FAIL%' then raise; end if;
    raise notice 'PASS 9 invalid reservation is rejected';
  end;
end $$;
