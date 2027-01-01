#!/usr/bin/env bash
# Smoke-test supabase/migrations on a throwaway local Postgres (needs initdb/pg_ctl/psql on PATH).
# Usage: scripts/test-db.sh
set -euo pipefail
cd "$(dirname "$0")/.."
DIR=$(mktemp -d)
PORT=${PORT:-5439}
initdb -D "$DIR/data" -A trust -U postgres >/dev/null
pg_ctl -D "$DIR/data" -o "-p $PORT -k $DIR" -l "$DIR/log" start >/dev/null
trap 'pg_ctl -D "$DIR/data" stop >/dev/null; rm -rf "$DIR"' EXIT
P="psql -h $DIR -p $PORT -U postgres -v ON_ERROR_STOP=1 -q"
$P -c "create database t"
$P -d t -f supabase/tests/00_supabase_stubs.sql
for f in supabase/migrations/*.sql; do
  # pg_net is a Supabase extension; it is stubbed in 00_supabase_stubs.sql.
  sed 's/^create extension if not exists pg_net.*$//' "$f" | $P -d t
done
$P -d t -f supabase/tests/10_rls_smoke.sql
$P -d t -f supabase/tests/20_hardening.sql
if $P -d t -At -f supabase/checks/security_check.sql | grep -v '^OK'; then echo "security_check.sql reported problems"; exit 1; fi
echo "DB smoke test finished."
