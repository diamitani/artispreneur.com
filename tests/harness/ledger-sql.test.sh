#!/usr/bin/env bash
# Applies migrations 017 + 018 + 023 to a fresh database and runs the
# ledger assertions. Needs a reachable Postgres; set PGHOST/PGPORT/PGUSER.
#   PGHOST=/path/to/socket PGPORT=54329 PGUSER=postgres tests/harness/ledger-sql.test.sh
set -euo pipefail
cd "$(dirname "$0")/../.."
DB="rostr_ledger_test_$$"
psql -v ON_ERROR_STOP=1 -q -d postgres -c "create database $DB"
trap 'psql -q -d postgres -c "drop database if exists $DB" >/dev/null' EXIT
run() { psql -v ON_ERROR_STOP=1 -q -d "$DB" "$@" 2>&1; }
if ! out=$(run -f tests/harness/sql/stubs.sql \
  -f supabase/migrations/017_rostr_runtime.sql \
  -f supabase/migrations/018_rostr_atomic_worker.sql \
  -f supabase/migrations/023_rostr_ledger.sql \
  -f tests/harness/sql/ledger.test.sql); then
  echo "$out" | grep -vE "NOTICE: +(policy|relation|function)" ; echo "✗ ledger SQL tests failed"; exit 1
fi
echo "$out" | grep -oE "PASS .*"
# Re-apply 023 to prove it is idempotent.
if ! out=$(run -f supabase/migrations/023_rostr_ledger.sql); then echo "$out"; echo "✗ 023 is not idempotent"; exit 1; fi
echo "✓ 023 re-applied cleanly (idempotent)"
