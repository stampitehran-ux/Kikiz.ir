begin;
insert into auth.users(id) values ('00000000-0000-4000-8000-000000000004');
insert into storage.objects(bucket_id,name) values('project-media','library/qa-team.png'),('project-media','library/qa-draft-team.png');
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000004","app_metadata":{"role":"kikiz_admin"}}',true);
insert into public.team_members(slug,locale,name,role_title,status,portrait_path,portrait_alt)
values ('qa-member','fa','QA name','QA role','published','library/qa-team.png','QA alt'),
 ('qa-draft-team','fa','QA draft','QA role','draft','library/qa-draft-team.png','');
do $$ begin
  begin
   update public.team_members set portrait_alt='' where slug='qa-member';
   raise exception 'missing alt published';
  exception when check_violation then null;end;
  begin
   update public.team_members set role_title=' ' where slug='qa-member';
   raise exception 'empty role published';
  exception when check_violation then null;end;
  if (select count(*) from public.team_audit_log)<>2 then raise exception 'team audit failed';end if;
end $$;
reset role;
set local role anon;
select set_config('request.jwt.claims','{}',true);
select set_config('storage.operation','storage.object.get_authenticated',true);
do $$ begin
 if (select array_agg(slug) from public.team_members) is distinct from array['qa-member'] then raise exception 'anon team visibility';end if;
 if (select array_agg(name) from storage.objects) is distinct from array['library/qa-team.png'] then raise exception 'anon portrait visibility';end if;
 begin perform * from public.team_audit_log;raise exception 'anon audit available';exception when insufficient_privilege then null;end;
end $$;
reset role;
set local role authenticated;
select set_config('request.jwt.claims','{"user_metadata":{"role":"kikiz_admin"}}',true);
do $$ begin
 if (select count(*) from public.team_members)<>1 then raise exception 'forged admin can read drafts';end if;
 begin
  insert into public.team_members(slug) values('forged');
  raise exception 'forged admin insert';
 exception when insufficient_privilege then null;end;
end $$;
select set_config('request.jwt.claims','{"app_metadata":{"role":"kikiz_admin"}}',true);
update public.team_members set status='archived' where slug='qa-member';
reset role;
set local role anon;
select set_config('request.jwt.claims','{}',true);
do $$ begin
 if exists(select 1 from public.team_members) or exists(select 1 from storage.objects) then raise exception 'archive still public';end if;
end $$;
reset role;
rollback;
