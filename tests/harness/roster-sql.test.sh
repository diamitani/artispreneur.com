#!/usr/bin/env bash
# Applies migrations 036 + 069 to a fresh database and runs the roster
# assertions. Needs a reachable Postgres; set PGHOST/PGPORT/PGUSER.
set -euo pipefail
cd "$(dirname "$0")/../.."
DB="roster_test_$$"
psql -v ON_ERROR_STOP=1 -q -d postgres -c "create database $DB"
trap 'psql -q -d postgres -c "drop database if exists $DB" >/dev/null' EXIT
run() { psql -v ON_ERROR_STOP=1 -q -d "$DB" "$@" 2>&1; }
if ! out=$(run -f tests/harness/sql/stubs.sql \
  -f supabase/migrations/036_label_roster.sql \
  -f supabase/migrations/069_roster_invites.sql \
  -f tests/harness/sql/roster.test.sql); then
  echo "$out"; echo "✗ roster SQL tests failed"; exit 1
fi
echo "$out" | grep -oE "PASS .*"
if ! out=$(run -f supabase/migrations/069_roster_invites.sql); then echo "$out"; echo "✗ 069 is not idempotent"; exit 1; fi
echo "✓ 069 re-applied cleanly (idempotent)"
# Two artists race for the last seat: exactly one gets in.
psql -q -d "$DB" -c "delete from public.roster_members; delete from public.roster_invites;
  insert into public.roster_invites (workspace_id,email,artist_label,token_hash,expires_at)
  select id, e||'@x.co', e, lpad(n,64,'0'), now()+interval '1 day' from public.label_workspaces, (values ('r1','91'),('r2','92')) v(e,n) where owner_user_id='mgr'"
psql -Atq -d "$DB" -c "begin; select public.roster_accept_invite(lpad('91',64,'0'),'r1','r1@x.co','{catalog}',1); select pg_sleep(1); commit;" >/dev/null &
sleep 0.3
second=$(psql -Atq -d "$DB" -c "select public.roster_accept_invite(lpad('92',64,'0'),'r2','r2@x.co','{catalog}',1)")
wait
active=$(psql -Atq -d "$DB" -c "select count(*) from public.roster_members where status='active'")
[ "$second" = "no_seats" ] && [ "$active" = "1" ] || { echo "✗ seat race: second=$second active=$active"; exit 1; }
echo "✓ two artists racing for one seat: one accepted, one refused"
