-- Exercises migrations 017 + 018 + 023 against stubs.sql in a throwaway DB.
-- Run: tests/harness/ledger-sql.test.sh   (needs a local Postgres)
\set ON_ERROR_STOP 1
insert into auth.users values
  ('11111111-1111-4111-8111-111111111111'),
  ('33333333-3333-4333-8333-333333333333');
insert into public.profiles values
  ('11111111-1111-4111-8111-111111111111','free'),
  ('33333333-3333-4333-8333-333333333333','free');
insert into public.products values ('create-an-artist-bio');

create function pg_temp.new_run(rid uuid, uid uuid) returns void language sql as $$
  insert into public.rostr_runs(id,project_id,user_id,record) values (rid,'artispreneur',uid,
    jsonb_build_object('id',rid,'projectId','artispreneur','status','queued',
      'tasks',jsonb_build_array(jsonb_build_object('id','99999999-9999-4999-8999-999999999999','status','pending'))));
$$;
create function pg_temp.previews(uid uuid) returns int language sql as $$
  select coalesce((select used_count from public.service_previews
    where user_id = uid::text and product_slug = 'create-an-artist-bio'), 0);
$$;
create function pg_temp.tokens(uid uuid) returns bigint language sql as $$
  select coalesce((select tokens_used from public.token_budgets where user_id = uid), 0);
$$;

do $$
declare u uuid := '11111111-1111-4111-8111-111111111111';
        u2 uuid := '33333333-3333-4333-8333-333333333333';
        r jsonb; s jsonb;
        receipt jsonb := '{"objective":"x","complete":false,"checks":[],"unverified":[],"rejected":[]}';
begin
  -- 1. Plain claim works (018 errored with text = uuid).
  perform pg_temp.new_run('a0000000-0000-4000-8000-000000000001', u);
  r := public.rostr_claim_run('artispreneur', u, 'a0000000-0000-4000-8000-000000000001');
  assert r->>'state' = 'claimed', 'plain claim: ' || r::text;
  assert pg_temp.tokens(u) = 10000, 'claim reserves 10,000 tokens';
  s := public.rostr_settle_run('artispreneur', u, 'a0000000-0000-4000-8000-000000000001', 'done',
    '99999999-9999-4999-8999-999999999999', 'draft', receipt, 1234);
  assert s->>'status' = 'done', 'settle done';
  assert pg_temp.tokens(u) = 1234, 'settle replaces reservation with actual usage';
  raise notice 'PASS 1 plain claim + settle meters actual tokens';

  -- 2. Preview claim consumes exactly one preview atomically with the claim.
  perform pg_temp.new_run('a0000000-0000-4000-8000-000000000002', u);
  r := public.rostr_claim_run_preview('artispreneur', u, 'a0000000-0000-4000-8000-000000000002', 'create-an-artist-bio', 1);
  assert r->>'state' = 'claimed', 'preview claim: ' || r::text;
  assert r->'record'->'previewConsumed'->>'productSlug' = 'create-an-artist-bio', 'run records preview';
  assert pg_temp.previews(u) = 1, 'one preview used';
  raise notice 'PASS 2 preview consumed with claim';

  -- 3. Quota exhausted → refused, nothing consumed, run stays queued.
  perform pg_temp.new_run('a0000000-0000-4000-8000-000000000003', u);
  r := public.rostr_claim_run_preview('artispreneur', u, 'a0000000-0000-4000-8000-000000000003', 'create-an-artist-bio', 1);
  assert r->>'state' = 'preview_exhausted', 'exhausted: ' || r::text;
  assert pg_temp.previews(u) = 1, 'no extra preview';
  assert (select record->>'status' from public.rostr_runs where id='a0000000-0000-4000-8000-000000000003') = 'queued', 'run untouched';
  raise notice 'PASS 3 exhausted preview refused, nothing consumed';

  -- 4. Failed preview run refunds the preview.
  s := public.rostr_settle_run('artispreneur', u, 'a0000000-0000-4000-8000-000000000002', 'failed',
    '99999999-9999-4999-8999-999999999999', 'Worker execution failed', receipt, 10000);
  assert s->>'status' = 'failed', 'settle failed';
  assert pg_temp.previews(u) = 0, 'preview refunded on failure';
  raise notice 'PASS 4 failed run refunds the preview';

  -- 5. A refused claim (already claimed) rolls back the preview and the tokens.
  perform pg_temp.new_run('a0000000-0000-4000-8000-000000000005', u2);
  r := public.rostr_claim_run('artispreneur', u2, 'a0000000-0000-4000-8000-000000000005');
  assert r->>'state' = 'claimed';
  r := public.rostr_claim_run_preview('artispreneur', u2, 'a0000000-0000-4000-8000-000000000005', 'create-an-artist-bio', 1);
  assert r->>'state' = 'already_claimed', 'double claim refused: ' || r::text;
  assert pg_temp.previews(u2) = 0, 'refused claim burns no preview';
  assert pg_temp.tokens(u2) = 10000, 'refused claim reserves no extra tokens';
  raise notice 'PASS 5 refused claim rolls back preview and tokens';

  -- 6. Successful preview run keeps the preview spent.
  perform pg_temp.new_run('a0000000-0000-4000-8000-000000000006', u);
  r := public.rostr_claim_run_preview('artispreneur', u, 'a0000000-0000-4000-8000-000000000006', 'create-an-artist-bio', 1);
  assert r->>'state' = 'claimed';
  s := public.rostr_settle_run('artispreneur', u, 'a0000000-0000-4000-8000-000000000006', 'done',
    '99999999-9999-4999-8999-999999999999', 'draft', receipt, 900);
  assert pg_temp.previews(u) = 1, 'successful run keeps preview spent';
  raise notice 'PASS 6 successful preview run keeps the preview spent';

  -- 7. Ledger and checkpoints accept one row per run / phase.
  insert into public.rostr_usage_ledger(run_id,user_id,project_id,skill,model,tokens_in,tokens_out,status,entitlement)
    values ('a0000000-0000-4000-8000-000000000006', u, 'artispreneur', 'create-an-artist-bio', 'openai/gpt-4o-mini', 700, 200, 'done', 'preview');
  insert into public.rostr_run_steps(run_id,user_id,project_id,phase,detail)
    values ('a0000000-0000-4000-8000-000000000006', u, 'artispreneur', 'settled', '{"status":"done"}');
  begin
    insert into public.rostr_usage_ledger(run_id,user_id,project_id,skill,status,entitlement)
      values ('a0000000-0000-4000-8000-000000000006', u, 'artispreneur', 'create-an-artist-bio', 'done', 'preview');
    raise exception 'duplicate ledger row accepted';
  exception when unique_violation then null;
  end;
  begin
    insert into public.rostr_run_steps(run_id,user_id,project_id,phase)
      values ('a0000000-0000-4000-8000-000000000006', u, 'artispreneur', 'teleported');
    raise exception 'unknown phase accepted';
  exception when check_violation then null;
  end;
  raise notice 'PASS 7 one ledger row per run; checkpoint phases are constrained';
end $$;
