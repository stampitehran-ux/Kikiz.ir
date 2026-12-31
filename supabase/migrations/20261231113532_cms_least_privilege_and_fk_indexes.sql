-- RLS already denies anonymous writes and audit access; explicitly remove
-- platform default grants so accidental policy changes cannot widen access.
revoke all on public.projects,public.project_audit_log from public,anon,authenticated;
grant select on public.projects to anon,authenticated;
grant insert,update,delete on public.projects to authenticated;
grant select on public.project_audit_log to authenticated;
-- Actor/owner foreign keys were reported unindexed by hosted performance advisor.
-- Keep existing query indexes despite near-empty dev statistics.
create index if not exists projects_created_by_idx on public.projects(created_by);
create index if not exists projects_updated_by_idx on public.projects(updated_by);
create index if not exists project_audit_actor_idx on public.project_audit_log(actor_id);
create index if not exists editorial_audit_actor_idx on public.editorial_audit_log(actor_id);
create index if not exists team_audit_actor_idx on public.team_audit_log(actor_id);
