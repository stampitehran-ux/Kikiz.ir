-- TEST DB ONLY. Synthetic records are transaction-local and rolled back.
begin;
insert into auth.users(id) values ('00000000-0000-4000-8000-000000000003');
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000003","app_metadata":{"role":"kikiz_admin"}}',true);
do $$
declare project_id uuid;
declare publish_time timestamptz;
begin
  begin
    insert into public.projects(slug,name,hero_media_path,gallery) values
      ('qa-4-images','QA fixture','qa/cover.png','[{"path":"qa/a.png"},{"path":"qa/b.png"},{"path":"qa/c.png"}]');
    raise exception 'four images improperly allowed';
  exception when check_violation then null;
  end;
  begin
    insert into public.projects(slug,name,intro,status) values
      ('qa-empty-publish','QA fixture',E' \n\t','published');
    raise exception 'whitespace introduction improperly published';
  exception when check_violation then null;
  end;
  insert into public.projects(slug,name,hero_media_path,gallery,status)
    values('qa-media-limit','QA fixture','qa/cover.png','[{"path":"qa/a.png"},{"path":"qa/b.png"}]','draft')
    returning id into project_id;
  begin
    update public.projects set gallery=gallery||'[{"path":"qa/c.png"}]'::jsonb where id=project_id;
    raise exception 'fourth image update improperly accepted';
  exception when check_violation then null;
  end;
  update public.projects set hero_media_path='qa/replacement.png' where id=project_id;
  update public.projects set intro='QA approved introduction',status='published',published_at='1900-01-01' where id=project_id;
  select published_at into publish_time from public.projects where id=project_id;
  if publish_time < now()-interval '1 minute' or publish_time is null then raise exception 'server publish time not enforced'; end if;
  update public.projects set intro='QA revised introduction',published_at='1900-01-01' where id=project_id;
  if (select published_at from public.projects where id=project_id) is distinct from publish_time then raise exception 'publication timestamp changed'; end if;
  update public.projects set status='archived' where id=project_id;
  if (select published_at from public.projects where id=project_id) is not null then raise exception 'archive kept public timestamp'; end if;
end; $$;
reset role;
rollback;
