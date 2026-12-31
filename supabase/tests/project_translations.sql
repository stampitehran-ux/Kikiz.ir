begin;
insert into auth.users(id) values ('00000000-0000-4000-8000-000000000008');
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000008","app_metadata":{"role":"kikiz_admin"}}',true);
insert into public.projects(id,slug,name,intro,status,hero_media_path)
values('00000000-0000-4000-8000-000000000088','qa-locale-parent','QA project','Original QA introduction','published','qa-locale-parent/cover.jpg');
insert into public.project_translations(project_id,locale,name,intro,seo_title,seo_description,media_copy)
values('00000000-0000-4000-8000-000000000088','en','QA English','Translated QA','QA English','Translated description','[{"path":"qa-locale-parent/cover.jpg","alt":"English alt"}]');
do $$ begin
 begin update public.project_translations set media_copy='[{"path":"unrelated/image.jpg","alt":"bad"}]';raise exception 'unrelated media accepted';
 exception when check_violation then null;end;
 begin update public.project_translations set status='published',media_copy='[]';raise exception 'missing alt published';
 exception when check_violation then null;end;
 begin update public.project_translations set locale='zh';raise exception 'identity update permitted';
 exception when insufficient_privilege then null;end;
end $$;
reset role;
set local role anon;
do $$ begin
 if has_table_privilege('anon','public.project_translations','INSERT') or has_table_privilege('anon','public.project_translation_audit','SELECT') then raise exception 'public write/audit grant';end if;
 if exists(select 1 from public.project_translations where locale='en') then raise exception 'draft leak';end if;end $$;
reset role;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000008","user_metadata":{"role":"kikiz_admin"}}',true);
do $$ begin
 if exists(select 1 from public.project_translations) then raise exception 'forged admin read';end if;
 if has_column_privilege('authenticated','public.project_translations','source_updated_at','UPDATE') or has_column_privilege('authenticated','public.project_translations','published_at','INSERT') then raise exception 'client-owned server timestamps';end if;
 update public.project_translations set status='published';if found then raise exception 'forged write';end if;
end $$;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000008","app_metadata":{"role":"kikiz_admin"}}',true);
update public.project_translations set status='published' where project_id='00000000-0000-4000-8000-000000000088';
reset role;
set local role anon;
do $$ begin if (select count(*) from public.project_translations where status='published')<>1 then raise exception 'published translation missing';end if;end $$;
reset role;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000008","app_metadata":{"role":"kikiz_admin"}}',true);
update public.projects set status='draft' where id='00000000-0000-4000-8000-000000000088';
do $$ begin
 begin update public.project_translations set intro='changed while parent draft';raise exception 'published translation editable while parent draft';
 exception when check_violation then null;end;
end $$;
reset role;
set local role anon;
do $$ begin if exists(select 1 from public.project_translations where status='published') then raise exception 'unpublished parent translation leak';end if;end $$;
reset role;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000008","app_metadata":{"role":"kikiz_admin"}}',true);
update public.project_translations set status='draft' where project_id='00000000-0000-4000-8000-000000000088';
delete from public.projects where id='00000000-0000-4000-8000-000000000088';
do $$ begin
 if exists(select 1 from public.project_translations where project_id='00000000-0000-4000-8000-000000000088') then raise exception 'translation cascade failed';end if;
 if (select count(*) from public.project_translation_audit where project_id='00000000-0000-4000-8000-000000000088')<4 then raise exception 'translation audit missing';end if;
end $$;
reset role;
rollback;
