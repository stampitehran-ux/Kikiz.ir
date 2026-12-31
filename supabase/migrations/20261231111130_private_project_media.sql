-- Keep object paths stable; change only bucket configuration and read policies.
-- Deployment requires owner approval and coordinated frontend transition.
update storage.buckets set public = false where id = 'project-media';
drop policy if exists "Public can view project media" on storage.objects;

-- Only direct downloads are exposed publicly, not list, copy or signing.
-- Require a reference from a published project; never use an admin-only helper
-- in the anonymous policy. Project RLS independently protects unpublished rows.
create policy "Public downloads published project media" on storage.objects
  for select to anon, authenticated using (
    bucket_id = 'project-media'
    and storage.allow_only_operation('storage.object.get_authenticated')
    and exists (
      select 1 from public.projects p
      where p.status = 'published'
        and p.intro ~ '[^[:space:]]'
        and (p.hero_media_path = storage.objects.name
          or p.gallery @> jsonb_build_array(jsonb_build_object('path', storage.objects.name)))
    )
  );
create policy "KIKIZ admins read project media" on storage.objects
  for select to authenticated using (
    bucket_id = 'project-media' and private.is_kikiz_admin()
  );
