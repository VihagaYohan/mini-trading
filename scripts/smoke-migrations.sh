#!/usr/bin/env bash
set -euo pipefail

# Share only the Unix socket. A fallback to TCP must fail.
volume=$(docker volume create)
db=
cleanup() {
  if [[ -n "$db" ]]; then docker rm -fv "$db" >/dev/null; fi
  docker volume rm "$volume" >/dev/null
}
trap cleanup EXIT
db=$(docker run -d -v "$volume:/var/run/postgresql" \
  -e POSTGRES_PASSWORD="$(openssl rand -hex 16)" postgres:16-alpine)
for attempt in {1..30}; do
  if docker exec "$db" pg_isready -h 127.0.0.1 -q; then break; fi
  sleep 1
done
for attempt in 1 2; do
  docker run --rm --network none \
    --mount "type=volume,src=$volume,dst=/cloudsql/test:region:db" \
    -e CLOUD_SQL_CONNECTION_NAME=test:region:db \
    -e DATABASE_URL=postgres://postgres@localhost/postgres \
    "${1:-mini-api}" node --import tsx src/database.ts migrate
  count=$(docker exec "$db" psql -U postgres -Atc 'select count(*) from drizzle.__drizzle_migrations')
  migrations=(apps/api/drizzle/*.sql)
  [[ "$count" == "${#migrations[@]}" ]] || exit 1
  echo "Migration pass $attempt recorded $count migrations"
done
