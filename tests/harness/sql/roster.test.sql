-- Assertions for 073_roster_invites.sql, run by tests/harness/roster-sql.test.sh.
create or replace function pg_temp.ok(cond boolean, msg text) returns void language plpgsql as $$
begin if cond is not true then raise exception 'FAIL %', msg; end if; raise notice 'PASS %', msg; end $$;
create or replace function pg_temp.h(n int) returns text language sql as $$ select lpad(n::text, 64, '0') $$;

insert into public.label_workspaces (owner_user_id, name) values ('mgr', 'Test roster'), ('mgr2', 'Other roster');

select pg_temp.ok((select result from public.roster_create_invite('nobody','a@x.co','A',pg_temp.h(1),3,now()+interval '7 days')) = 'no_workspace', 'no roster, no invite');
select pg_temp.ok((select result from public.roster_create_invite('mgr','A@x.co','Artist A',pg_temp.h(2),2,now()+interval '7 days')) = 'created', 'invite created');
select pg_temp.ok((select email from public.roster_invites where token_hash = pg_temp.h(2)) = 'a@x.co', 'email stored lowercase');
select pg_temp.ok((select result from public.roster_create_invite('mgr','a@x.co','Artist A',pg_temp.h(3),2,now()+interval '7 days')) = 'created', 're-invite replaces');
select pg_temp.ok((select count(*) from public.roster_invites where status = 'pending') = 1, 'one pending invite per email');
select pg_temp.ok(public.roster_accept_invite(pg_temp.h(2),'artA','a@x.co','{catalog}',2) = 'not_found', 'replaced link is dead');
select pg_temp.ok((select result from public.roster_create_invite('mgr','b@x.co','Artist B',pg_temp.h(4),2,now()+interval '7 days')) = 'created', 'second seat');
select pg_temp.ok((select result from public.roster_create_invite('mgr','c@x.co','Artist C',pg_temp.h(5),2,now()+interval '7 days')) = 'no_seats', 'pending invites hold seats');

select pg_temp.ok(public.roster_accept_invite(pg_temp.h(3),'artA','other@x.co','{catalog}',2) = 'wrong_email', 'forwarded link refused');
select pg_temp.ok(public.roster_accept_invite(pg_temp.h(3),'artA',null,'{catalog}',2) = 'wrong_email', 'missing email refused');
select pg_temp.ok(public.roster_accept_invite(pg_temp.h(3),'mgr','a@x.co','{catalog}',2) = 'own_roster', 'owner cannot join own roster');
select pg_temp.ok(public.roster_accept_invite(pg_temp.h(3),'artA','a@x.co','{}',2) = 'no_scopes', 'consent needs a choice');
select pg_temp.ok(public.roster_accept_invite(pg_temp.h(3),'artA','a@x.co',null,2) = 'no_scopes', 'null consent refused');
select pg_temp.ok((select count(*) from public.roster_members) = 0, 'refusals add nobody');
select pg_temp.ok(public.roster_accept_invite(pg_temp.h(3),'artA','A@X.co','{catalog,contracts}',2) = 'accepted', 'accepted');
select pg_temp.ok((select scopes = '{catalog,contracts}' and status = 'active' and consented_at is not null from public.roster_members where artist_user_id = 'artA'), 'consent recorded');
select pg_temp.ok(public.roster_accept_invite(pg_temp.h(3),'artA','a@x.co','{royalties}',2) = 'not_found', 'link works once');
select pg_temp.ok(public.roster_accept_invite(pg_temp.h(4),'artB','b@x.co','{catalog}',1) = 'no_seats', 'seat limit holds on accept');

update public.roster_invites set expires_at = now() - interval '1 minute' where token_hash = pg_temp.h(4);
select pg_temp.ok(public.roster_accept_invite(pg_temp.h(4),'artB','b@x.co','{catalog}',5) = 'expired', 'expired link refused');
select pg_temp.ok((select result from public.roster_create_invite('mgr','c@x.co','Artist C',pg_temp.h(6),2,now()+interval '7 days')) = 'created', 'expired invites free the seat');

do $$ begin
  begin update public.roster_members set scopes = '{everything}'; raise exception 'FAIL unknown scope allowed';
  exception when check_violation then raise notice 'PASS unknown scope refused'; end;
end $$;
select pg_temp.ok(not has_table_privilege('authenticated','public.roster_invites','select') and not has_table_privilege('anon','public.roster_invites','select'), 'browser roles cannot read invites');
select pg_temp.ok(not has_function_privilege('authenticated','public.roster_accept_invite(text,text,text,text[],int)','execute') and not has_function_privilege('anon','public.roster_create_invite(text,text,text,text,int,timestamptz)','execute'), 'browser roles cannot call the functions');
