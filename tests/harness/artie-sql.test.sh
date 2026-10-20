#!/usr/bin/env bash
# Applies the Ask Artie migrations (030+) to a fresh database and runs the
# assertions. Needs a reachable Postgres; set PGHOST/PGPORT/PGUSER.
#   PGHOST=/path/to/socket PGPORT=54329 PGUSER=postgres tests/harness/artie-sql.test.sh
set -euo pipefail
cd "$(dirname "$0")/../.."
DB="artie_test_$$"
MIGRATIONS=(supabase/migrations/030_agent_proposals.sql supabase/migrations/031_chat_message_allowance.sql)
psql -v ON_ERROR_STOP=1 -q -d postgres -c "create database $DB"
trap 'psql -q -d postgres -c "drop database if exists $DB" >/dev/null' EXIT
run() { psql -v ON_ERROR_STOP=1 -q -tA -d "$DB" "$@" 2>&1; }
args=(-c "create extension if not exists pgcrypto" -f tests/harness/sql/stubs.sql)
for m in "${MIGRATIONS[@]}"; do args+=(-f "$m"); done
if ! out=$(run "${args[@]}" -f tests/harness/sql/artie.test.sql); then
  echo "$out" | grep -vE "NOTICE: +(policy|relation|function|extension)"; echo "✗ Artie SQL tests failed"; exit 1
fi
echo "$out" | grep -oE "PASS .*"
for m in "${MIGRATIONS[@]}"; do
  if ! out=$(run -f "$m"); then echo "$out"; echo "✗ $m is not idempotent"; exit 1; fi
done
echo "✓ Artie migrations re-applied cleanly (idempotent)"
