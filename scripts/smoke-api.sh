#!/usr/bin/env bash
set -euo pipefail
id=$(docker run -d -p 127.0.0.1::9090 -e PORT=9090 "${1:-mini-api}")
trap 'docker rm -f "$id" >/dev/null' EXIT
url="http://$(docker port "$id" 9090/tcp)"
curl -fsS --retry 10 --retry-delay 1 --retry-all-errors --max-time 3 "$url/health" >/dev/null || {
  docker logs "$id"
  exit 1
}
pnpm --filter @mini/api exec tsx test/smoke.ts "$url"
