-- Anonymous traffic must never execute the authenticated-only admin helper.
-- Keep the existing private function privileges intact.
drop policy if exists "Public reads published; admins read all" on public.projects;
create policy "Public reads published projects"
  on public.projects for select to anon, authenticated
  using (status = 'published');
create policy "KIKIZ admins read all projects"
  on public.projects for select to authenticated
  using ((select private.is_kikiz_admin()));
