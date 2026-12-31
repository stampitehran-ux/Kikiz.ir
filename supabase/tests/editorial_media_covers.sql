begin;
insert into storage.objects(bucket_id,name) values ('project-media','library/editorial.png'),('project-media','library/draft.png');
insert into public.editorial_entries(kind,pillar,locale,slug,title,summary,body,status,cover_media_path,cover_alt)
 values ('thinks','perspective','fa','qa-public-cover','QA title','QA summary','QA body','published','library/editorial.png','QA accessible image'),
 ('article',null,'en','qa-draft-cover','QA draft','','','draft','library/draft.png','');
do $$ begin
  begin
    update public.editorial_entries set cover_alt='' where slug='qa-public-cover';
    raise exception 'missing alt allowed for publication';
  exception when check_violation then null;end;
end $$;
set local role anon;
select set_config('request.jwt.claims','{}',true);
select set_config('storage.operation','storage.object.get_authenticated',true);
do $$ begin
  if (select array_agg(name) from storage.objects) is distinct from array['library/editorial.png'] then raise exception 'editorial public read failed';end if;
end $$;
select set_config('storage.operation','storage.object.sign',true);
do $$ begin if exists(select 1 from storage.objects) then raise exception 'editorial public signing allowed';end if;end $$;
reset role;
update public.editorial_entries set status='archived' where slug='qa-public-cover';
set local role anon;
select set_config('storage.operation','storage.object.get_authenticated',true);
do $$ begin if exists(select 1 from storage.objects) then raise exception 'archived editorial file readable';end if;end $$;
reset role;
rollback;
