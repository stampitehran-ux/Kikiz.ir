#!/usr/bin/env bash
# Local runtime only. Function is deliberately disabled and has no secrets.
set -euo pipefail
export KIKIZ_ALLOWED_ORIGINS=https://qa.example.test
unset KIKIZ_SUBMISSIONS_ENABLED KIKIZ_ALTCHA_HMAC_SECRET KIKIZ_RATE_HMAC_SECRET SUPABASE_SERVICE_ROLE_KEY
deno run --node-modules-dir=manual --cached-only --config=supabase/functions/submit-kikiz-inquiry/deno.json --allow-net=0.0.0.0:8000 --allow-env=KIKIZ_SUBMISSIONS_ENABLED,KIKIZ_ALLOWED_ORIGINS,KIKIZ_PRIVACY_VERSION,KIKIZ_RATE_HMAC_SECRET,KIKIZ_ALTCHA_HMAC_SECRET,SUPABASE_URL,SUPABASE_SERVICE_ROLE_KEY supabase/functions/submit-kikiz-inquiry/index.ts > /tmp/kikiz-edge-qa.log 2>&1 &
pid=$!
trap 'kill "$pid" 2>/dev/null || true' EXIT
code=000
for i in {1..15}; do
  code=$(curl -s -o /tmp/kikiz-edge-qa-response -w '%{http_code}' -X POST -H 'Origin: https://qa.example.test' -H 'Content-Type: application/json' --data '{}' http://127.0.0.1:8000/ || true)
  [ "$code" = "503" ] && break
  sleep 1
done
[ "$code" = "503" ]
grep -q '"unavailable"' /tmp/kikiz-edge-qa-response
[ "$(curl -s -o /dev/null -w '%{http_code}' -X POST -H 'Origin: https://evil.example.test' -H 'Content-Type: application/json' --data '{}' http://127.0.0.1:8000/)" = "403" ]
[ "$(curl -s -o /dev/null -w '%{http_code}' -X OPTIONS -H 'Origin: https://qa.example.test' http://127.0.0.1:8000/)" = "204" ]
echo 'PASS local Deno HTTP smoke: disabled 503 / denied origin 403 / preflight 204'
