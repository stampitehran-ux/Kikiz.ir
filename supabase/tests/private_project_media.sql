-- Disposable DB only; model Storage operations with the test helper.
begin;
insert into storage.objects(bucket_id,name) values
 ('project-media','qa/cover.png'),('project-media','qa/gallery.png'),
 ('project-media','qa/draft.png'),('project-media','qa/orphan.png'),('other','qa/cover.png');
insert into public.projects(slug,name,intro,status,hero_media_path,gallery) values
 ('qa-public-media','QA only','QA only','published','qa/cover.png','[{"path":"qa/gallery.png"}]'),
 ('qa-draft-media','QA only','','draft','qa/draft.png','[]');
do $$ begin
  if (select public from storage.buckets where id='project-media') then raise exception 'bucket still public'; end if;
end $$;
set local role anon;
select set_config('request.jwt.claims','{}',true);
select set_config('storage.operation','storage.object.get_authenticated',true);
do $$ begin
  if (select array_agg(name order by name) from storage.objects) is distinct from array['qa/cover.png','qa/gallery.png'] then raise exception 'anon download policy incorrect'; end if;
end $$;
select set_config('storage.operation','storage.object.sign',true);
do $$ begin if exists(select 1 from storage.objects) then raise exception 'anon sign permitted'; end if; end $$;
select set_config('storage.operation','storage.object.list',true);
do $$ begin if exists(select 1 from storage.objects) then raise exception 'anon list permitted'; end if; end $$;
reset role;
set local role authenticated;
select set_config('request.jwt.claims','{"user_metadata":{"role":"kikiz_admin"}}',true);
select set_config('storage.operation','storage.object.get_authenticated',true);
do $$ begin
  if (select count(*) from storage.objects) <> 2 then raise exception 'forged admin read'; end if;
  begin
    insert into storage.objects(bucket_id,name) values('project-media','qa/forged.png');
    raise exception 'forged admin upload';
  exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claims','{"app_metadata":{"role":"kikiz_admin"}}',true);
do $$ begin
  if (select count(*) from storage.objects) <> 4 then raise exception 'admin read incorrect'; end if;
end $$;
insert into storage.objects(bucket_id,name) values('project-media','qa/admin-new.png');
do $$ begin
  if not exists(select 1 from storage.objects where name='qa/admin-new.png') then raise exception 'admin upload not visible'; end if;
end $$;
delete from storage.objects where name='qa/admin-new.png';
update public.projects set status='archived' where slug='qa-public-media';
reset role;
set local role anon;
select set_config('request.jwt.claims','{}',true);
do $$ begin if exists(select 1 from storage.objects) then raise exception 'archive media still readable'; end if; end $$;
reset role;
rollback;
