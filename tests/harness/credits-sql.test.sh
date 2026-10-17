#!/usr/bin/env bash
# Applies migration 028 to a fresh database and runs the credit wallet
# assertions. Needs a reachable Postgres; set PGHOST/PGPORT/PGUSER.
#   PGHOST=/path/to/socket PGPORT=54329 PGUSER=postgres tests/harness/credits-sql.test.sh
set -euo pipefail
cd "$(dirname "$0")/../.."
DB="credits_test_$$"
psql -v ON_ERROR_STOP=1 -q -d postgres -c "create database $DB"
trap 'psql -q -d postgres -c "drop database if exists $DB" >/dev/null' EXIT
run() { psql -v ON_ERROR_STOP=1 -q -d "$DB" "$@" 2>&1; }
if ! out=$(run -c "create extension if not exists pgcrypto" \
  -f tests/harness/sql/stubs.sql \
  -f supabase/migrations/028_credit_wallet.sql \
  -f tests/harness/sql/credits.test.sql); then
  echo "$out" | grep -vE "NOTICE: +(policy|relation|function|extension)" ; echo "✗ credit wallet SQL tests failed"; exit 1
fi
echo "$out" | grep -oE "PASS .*"
# Re-apply 028 to prove it is idempotent.
if ! out=$(run -f supabase/migrations/028_credit_wallet.sql); then echo "$out"; echo "✗ 028 is not idempotent"; exit 1; fi
echo "✓ 028 re-applied cleanly (idempotent)"
