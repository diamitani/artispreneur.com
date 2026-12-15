-- Exercises migration 062 (artist context engine) against stubs.sql.
-- Run: tests/harness/context-engine-sql.test.sh   (needs a local Postgres)
\set ON_ERROR_STOP 1
-- auth.uid() from a session setting, the way PostgREST passes the JWT subject.
create or replace function auth.uid() returns uuid language sql stable as
  $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema auth to anon, authenticated, service_role;
grant usage on schema public to anon, authenticated, service_role;
alter role service_role bypassrls;
insert into auth.users values
  ('11111111-1111-4111-8111-111111111111'),
  ('22222222-2222-4222-8222-222222222222');

set role service_role;
insert into public.artist_sessions (user_id, workspace_id, source, summary, artist_said, reply_excerpt) values
  ('11111111-1111-4111-8111-111111111111','ws-a','chat','Chat on the Release desk','My single Midnight Drive comes out March 3','Here is a rollout plan'),
  ('11111111-1111-4111-8111-111111111111','ws-b','artie_run','Artie ran Artist bio','I am a drill producer from Atlanta',''),
  ('22222222-2222-4222-8222-222222222222','ws-a','chat','Chat on the Main desk','My single Midnight Drive is out in April','');
reset role;

do $$ begin
  if (select count(*) from public.artist_sessions) <> 3 then raise exception 'seed failed'; end if;
  raise notice 'PASS seed';
end $$;

set role anon;
do $$ begin
  begin perform 1 from public.artist_sessions limit 1;
    raise exception 'anon can read the log';
  exception when insufficient_privilege then raise notice 'PASS signed-out visitors cannot read it'; end;
end $$;
reset role;

set role authenticated;
set request.jwt.claim.sub = '11111111-1111-4111-8111-111111111111';
do $$
declare n int;
begin
  select count(*) into n from public.artist_sessions;
  if n <> 2 then raise exception 'owner sees % rows, want 2', n; end if;
  -- QUERY: websearch over what the artist said, scoped to one workspace.
  select count(*) into n from public.artist_sessions
   where workspace_id = 'ws-a' and search @@ websearch_to_tsquery('english', 'midnight or drive');
  if n <> 1 then raise exception 'ws-a search found %, want 1 (own row only)', n; end if;
  select count(*) into n from public.artist_sessions
   where workspace_id = 'ws-a' and search @@ websearch_to_tsquery('english', 'drill or atlanta');
  if n <> 0 then raise exception 'ws-a search leaked ws-b rows'; end if;
  raise notice 'PASS owner reads and searches only own rows in one workspace';
end $$;

-- Append-only: no edits, even to own rows.
do $$ begin
  begin update public.artist_sessions set summary = 'edited';
    raise exception 'update was allowed';
  exception when insufficient_privilege then raise notice 'PASS rows cannot be edited'; end;
end $$;

-- No writing into someone else's log.
do $$ begin
  begin insert into public.artist_sessions (user_id, workspace_id, source, summary)
          values ('22222222-2222-4222-8222-222222222222','ws-a','chat','spoofed');
    raise exception 'cross-user insert was allowed';
  exception when insufficient_privilege then raise notice 'PASS cannot write another account''s log'; end;
end $$;

-- Owner can delete own rows; another account's rows are untouched.
do $$ declare n int; begin
  delete from public.artist_sessions where workspace_id = 'ws-a';
  get diagnostics n = row_count;
  if n <> 1 then raise exception 'deleted %, want 1', n; end if;
  raise notice 'PASS owner deletes own rows only';
end $$;
reset role;
reset request.jwt.claim.sub;

do $$ begin
  if (select count(*) from public.artist_sessions where user_id = '22222222-2222-4222-8222-222222222222') <> 1
    then raise exception 'other account lost rows'; end if;
  begin insert into public.artist_sessions (user_id, workspace_id, source, summary, result)
          values ('11111111-1111-4111-8111-111111111111','ws-a','chat','x','maybe');
    raise exception 'bad result accepted';
  exception when check_violation then null; end;
  delete from auth.users where id = '22222222-2222-4222-8222-222222222222';
  if exists (select 1 from public.artist_sessions where user_id = '22222222-2222-4222-8222-222222222222')
    then raise exception 'rows survived account deletion'; end if;
  raise notice 'PASS checks hold and account deletion removes history';
end $$;
