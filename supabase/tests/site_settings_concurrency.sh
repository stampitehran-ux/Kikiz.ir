#!/usr/bin/env bash
# Disposable CI only. Two managers race to publish the same saved revision.
set -euo pipefail
[[ ${PGHOST:-} == localhost || ${PGHOST:-} == 127.0.0.1 ]]
[[ ${PGDATABASE:-} == kikiz_test || ${PGDATABASE:-} == kikiz25_security_test ]]
db() { psql -XAtq -v ON_ERROR_STOP=1 "$@"; }
[[ "$(db -c 'select current_database()')" == "$PGDATABASE" ]]
tmp=$(mktemp -d)
trap 'rm -f "$tmp/1" "$tmp/2"; rmdir "$tmp"' EXIT
manager="set role authenticated; set request.jwt.claims='{\"sub\":\"00000000-0000-4000-8000-000000000252\",\"app_metadata\":{\"role\":\"kikiz_admin\"}}';"
rev=$(db -c "$manager insert into public.website_settings(locale,brand_name) values('zh','Synthetic race') returning updated_at")
pids=()
for i in 1 2; do
  db -c "$manager
    do \$\$ begin
      perform public.publish_website_version('zh',null,null,'$rev',null);
      perform pg_sleep(0.25);
      perform set_config('test.publish','success',true);
    exception when sqlstate 'PT409' then
      perform set_config('test.publish','conflict',true);
    end \$\$;
    select current_setting('test.publish');" > "$tmp/$i" &
  pids+=("$!")
done
for pid in "${pids[@]}"; do wait "$pid"; done
[[ "$(sort "$tmp/1" "$tmp/2")" == $'conflict\nsuccess' ]]
[[ "$(db -c "$manager select count(*) from public.website_settings where locale='zh' and brand_name='Synthetic race' and updated_at<>'$rev'")" == 2 ]]
db -c "$manager delete from public.website_settings where locale='zh' and brand_name='Synthetic race';"
echo "PASS website publication race (one success, one revision conflict)"
