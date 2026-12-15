#!/usr/bin/env bash
# Applies migration 062 (artist context engine) to a fresh database and runs
# the isolation, append-only and search assertions. Needs a reachable
# Postgres; set PGHOST/PGPORT/PGUSER.
#   PGHOST=/path/to/socket PGPORT=54329 PGUSER=postgres tests/harness/context-engine-sql.test.sh
set -euo pipefail
cd "$(dirname "$0")/../.."
DB="context_engine_test_$$"
psql -v ON_ERROR_STOP=1 -q -d postgres -c "create database $DB"
trap 'psql -q -d postgres -c "drop database if exists $DB" >/dev/null' EXIT
run() { psql -v ON_ERROR_STOP=1 -q -d "$DB" "$@" 2>&1; }
# Like Supabase: new public tables are fully granted to anon/authenticated,
# so the test proves 062's own revokes (no edits, no anon access).
SUPA="alter default privileges in schema public grant all on tables to anon, authenticated, service_role;"
if ! out=$(run -f tests/harness/sql/stubs.sql -c "$SUPA" \
  -f supabase/migrations/062_artist_context_engine.sql \
  -f tests/harness/sql/context-engine.test.sql); then
  echo "$out" | grep -vE "NOTICE: +(policy|relation|function)" ; echo "✗ context engine SQL tests failed"; exit 1
fi
echo "$out" | grep -oE "PASS .*"
if ! out=$(run -f supabase/migrations/062_artist_context_engine.sql); then echo "$out"; echo "✗ 062 is not idempotent"; exit 1; fi
echo "✓ 062 re-applied cleanly (idempotent)"
