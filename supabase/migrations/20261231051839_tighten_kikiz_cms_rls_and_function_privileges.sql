create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;
create or replace function private.is_kikiz_admin()
returns boolean language sql stable security definer set search_path = ''
as $$ select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'kikiz_admin', false); $$;
revoke all on function private.is_kikiz_admin() from public,anon,authenticated;
grant execute on function private.is_kikiz_admin() to authenticated;
revoke all on function public.is_kikiz_admin() from public,anon,authenticated;
revoke all on function public.audit_project_changes() from public,anon,authenticated;

drop policy if exists "Public can read published projects" on public.projects;
drop policy if exists "KIKIZ admins manage projects" on public.projects;
create policy "Public reads published; admins read all" on public.projects for select to anon,authenticated using(status='published' or private.is_kikiz_admin());
create policy "KIKIZ admins insert projects" on public.projects for insert to authenticated with check(private.is_kikiz_admin());
create policy "KIKIZ admins update projects" on public.projects for update to authenticated using(private.is_kikiz_admin()) with check(private.is_kikiz_admin());
create policy "KIKIZ admins delete projects" on public.projects for delete to authenticated using(private.is_kikiz_admin());
drop policy if exists "KIKIZ admins read project audit log" on public.project_audit_log;
create policy "KIKIZ admins read project audit log" on public.project_audit_log for select to authenticated using(private.is_kikiz_admin());

drop policy if exists "KIKIZ admins upload project media" on storage.objects;
create policy "KIKIZ admins upload project media" on storage.objects for insert to authenticated with check(bucket_id='project-media' and private.is_kikiz_admin());
drop policy if exists "KIKIZ admins update project media" on storage.objects;
create policy "KIKIZ admins update project media" on storage.objects for update to authenticated using(bucket_id='project-media' and private.is_kikiz_admin()) with check(bucket_id='project-media' and private.is_kikiz_admin());
drop policy if exists "KIKIZ admins delete project media" on storage.objects;
create policy "KIKIZ admins delete project media" on storage.objects for delete to authenticated using(bucket_id='project-media' and private.is_kikiz_admin());
