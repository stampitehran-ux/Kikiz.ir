-- Only scripts/recovery-drill.mjs may seed its fresh, loopback-only source.
begin;
do $$ begin
  if inet_server_addr() is distinct from inet '127.0.0.1' or current_setting('data_directory') !~ '^/tmp/kikiz-recovery-[A-Za-z0-9]+/source/data$'
     or exists (select from auth.users) or exists (select from storage.objects)
     or exists (select from public.projects) or exists (select from public.kikiz_submissions)
  then raise exception 'expected an empty synthetic recovery source'; end if;
end $$;

insert into auth.users(id) values ('00000000-0000-4000-8000-000000000023');
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-000000000023","app_metadata":{"role":"kikiz_admin"}}';
insert into storage.objects(bucket_id, name) values
  ('project-media','qa-recovery/draft.png'), ('project-media','qa-recovery/public.png');
insert into public.projects(slug, name, status, intro, hero_media_path, created_by, updated_by) values
  ('qa-recovery-draft', 'Synthetic draft', 'draft', '', 'qa-recovery/draft.png', auth.uid(), auth.uid()),
  ('qa-recovery-public', 'Synthetic public', 'published', 'QA only', 'qa-recovery/public.png', auth.uid(), auth.uid());
commit;
