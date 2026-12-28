#!/usr/bin/env bash
# Runs the database tests on a throwaway local Postgres (needs initdb/pg_ctl/psql, no Docker).
#   npm run test:db
set -euo pipefail
cd "$(dirname "$0")/.."
bin=$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1 || true)
export PATH="${bin:+$bin:}$PATH"
dir=$(mktemp -d); as=()
if [ "$(id -u)" = 0 ]; then chown postgres "$dir"; as=(runuser -u postgres --); fi
stop() { "${as[@]}" pg_ctl -D "$dir/db" -m immediate stop >/dev/null 2>&1 || true; rm -rf "$dir"; }
trap stop EXIT
cd "$dir"
"${as[@]}" "$(command -v initdb)" -D "$dir/db" -U postgres -A trust -E UTF8 --locale=C >/dev/null
"${as[@]}" "$(command -v pg_ctl)" -D "$dir/db" -o "-c listen_addresses='' -k $dir" -l "$dir/log" -w start >/dev/null
cd "$OLDPWD"
run() { psql -h "$dir" -U postgres -v ON_ERROR_STOP=1 -q -At "$@"; }
run -f tests/stub_supabase.sql
for f in migrations/*.sql; do sed '/^create extension /d' "$f" | run >/dev/null; done
for f in circles accounts discussion admin alerts private_circles open_discussions reader_notes; do run -f "tests/$f.sql" 2>&1 | sed -n 's/.*\(ok: \|FAILED\|ERROR\)/\1/p' | tee -a "$dir/out"; done
# Two readers racing for the last place: exactly one gets in.
run -c "insert into auth.users select ('00000000-0000-0000-0000-00000000000'||n)::uuid from generate_series(1,3) n;
  insert into public.circles (id,book_id,status,starts_on,ends_on,capacity) values ('c0000000-0000-0000-0000-000000000009','atomic','published',current_date,current_date+9,2);
  insert into public.circle_members (circle_id, user_id) values ('c0000000-0000-0000-0000-000000000009','00000000-0000-0000-0000-000000000001');"
for n in 2 3; do
  run -c "begin; set local request.jwt.claim.sub='00000000-0000-0000-0000-00000000000$n'; set local role authenticated;
    select public.join_circle('c0000000-0000-0000-0000-000000000009'); select pg_sleep(1); commit;" >/dev/null 2>&1 &
done
wait
[ "$(run -c 'select count(*) from public.circle_members')" = 2 ] && echo 'ok: last place goes to one reader' || { echo 'FAILED: last place'; exit 1; }
! grep -qE 'FAILED|ERROR' "$dir/out" && [ "$(grep -c '^ok' "$dir/out")" -eq "$(cat tests/circles.sql tests/accounts.sql tests/discussion.sql tests/admin.sql tests/alerts.sql tests/private_circles.sql tests/open_discussions.sql tests/reader_notes.sql | grep -cE "^select pg_temp\.(ok|fails)\(")" ]
