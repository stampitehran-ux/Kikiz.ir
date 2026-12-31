-- MANUAL RELEASE GATE: run only after owner approves retention and hosted cron.
-- Requires already-installed pg_cron, reviewed schedule privileges and migration
-- 20261231150044. Never run from CI or a public browser. The SQL function itself
-- is tested independently; no schedule is created by the branch migration.
-- UTC 01:15 = 04:45 Asia/Tehran (confirm actual cron timezone before approval).
select cron.schedule('kikiz-traffic-retention-v1','15 1 * * *',
  $$select private.purge_kikiz_traffic();$$);
-- Verify job time, database, execution role, first successful run and absence
-- of rows older than 90 full Tehran days. Keep job active while collector off.
-- Disable only with explicit owner authorization and alternative enforcement.
