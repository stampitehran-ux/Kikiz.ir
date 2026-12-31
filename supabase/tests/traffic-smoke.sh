#!/usr/bin/env bash
# Disabled actual local HTTP handler only; no external endpoint or secrets.
set -euo pipefail
export KIKIZ_TRAFFIC_ORIGINS=https://qa.example.test
unset KIKIZ_TRAFFIC_ENABLED KIKIZ_TRAFFIC_CONSENT_VERSION SUPABASE_SERVICE_ROLE_KEY
deno run --allow-net=0.0.0.0:8000 --allow-env=KIKIZ_TRAFFIC_ENABLED,KIKIZ_TRAFFIC_ORIGINS,KIKIZ_TRAFFIC_CONSENT_VERSION,SUPABASE_URL,SUPABASE_SERVICE_ROLE_KEY supabase/functions/record-kikiz-traffic/index.ts > /tmp/kikiz-traffic-edge-qa.log 2>&1 &
pid=$!
trap 'kill "$pid" 2>/dev/null || true' EXIT
code=000
for i in {1..15}; do
  code=$(curl -s -o /dev/null -w '%{http_code}' -X POST -H 'Origin: https://qa.example.test' -H 'Content-Type: application/json' --data '{}' http://127.0.0.1:8000/ || true)
  [ "$code" = "503" ] && break
  sleep 1
done
[ "$code" = "503" ]
[ "$(curl -s -o /dev/null -w '%{http_code}' -X POST -H 'Origin: https://evil.example.test' -H 'Content-Type: application/json' --data '{}' http://127.0.0.1:8000/)" = "403" ]
[ "$(curl -s -o /dev/null -w '%{http_code}' -X OPTIONS -H 'Origin: https://qa.example.test' http://127.0.0.1:8000/)" = "204" ]
echo 'PASS local traffic Deno HTTP smoke: disabled 503 / denied origin 403 / preflight 204'
