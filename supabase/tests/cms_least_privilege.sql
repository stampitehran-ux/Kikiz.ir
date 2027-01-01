do $$ begin
 if has_table_privilege('anon','public.project_audit_log','SELECT') or has_table_privilege('anon','public.project_audit_log','INSERT') then raise exception 'anon audit grants present';end if;
 if has_table_privilege('anon','public.projects','INSERT') or has_table_privilege('anon','public.projects','UPDATE') or has_table_privilege('anon','public.projects','DELETE') then raise exception 'anon project write grants present';end if;
 if not has_table_privilege('authenticated','public.project_audit_log','SELECT') or has_table_privilege('authenticated','public.project_audit_log','INSERT') or has_table_privilege('authenticated','public.project_audit_log','UPDATE') or has_table_privilege('authenticated','public.project_audit_log','DELETE') then raise exception 'audit authenticated grants incorrect';end if;
 if not has_table_privilege('authenticated','public.projects','INSERT') or not has_column_privilege('anon','public.projects','slug','SELECT') then raise exception 'expected project grants missing';end if;
 if (select count(*) from pg_indexes where schemaname='public' and indexname in('projects_created_by_idx','projects_updated_by_idx','project_audit_actor_idx','editorial_audit_actor_idx','team_audit_actor_idx'))<>5 then raise exception 'covering indexes missing';end if;
end $$;

-- Disposable PostgreSQL only. Use real role switches and a published row
-- with both actor IDs populated, so empty data or RLS cannot hide a bad grant.
begin;
do $$
declare reader text; relation regclass;
begin
  foreach reader in array array['anon','authenticated'] loop
    foreach relation in array array['public.projects'::regclass,'public.editorial_entries'::regclass,
                                     'public.team_members'::regclass,'public.project_translations'::regclass] loop
      if has_table_privilege(reader,relation,'SELECT') then
        raise exception '% can read future columns of %', reader, relation;
      end if;
      if has_column_privilege(reader,relation,'created_at','SELECT') <> (reader='authenticated') then
        raise exception 'unexpected lifecycle grant for % on %', reader, relation;
      end if;
    end loop;
    if has_column_privilege(reader,'public.projects','created_by','SELECT') or
       has_column_privilege(reader,'public.projects','updated_by','SELECT') then
      raise exception 'actor grant for %', reader;
    end if;
  end loop;
end $$;

insert into auth.users(id) values ('00000000-0000-4000-8000-000000000018');
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000018","app_metadata":{"role":"kikiz_admin"}}',true);
do $$
declare pid uuid; revision timestamptz; published timestamptz;
begin
  insert into public.projects(slug,name,intro,created_by,updated_by)
    values ('qa-column-case','QA case','Synthetic intro',auth.uid(),auth.uid())
    returning id,updated_at into strict pid,revision;
  insert into public.projects(slug,name) values ('qa-column-draft','Private fixture');
  update public.projects set status='published',updated_by=auth.uid()
    where id=pid and updated_at=revision returning published_at into strict published;
  if published is null or not exists (
    select 1 from public.project_audit_log where project_id=pid and actor_id=auth.uid()
      and action='update' and new_record->>'created_by'=auth.uid()::text
      and new_record->>'updated_by'=auth.uid()::text
  ) then raise exception 'manager publication or actor audit failed'; end if;
end $$;
reset role;

create function pg_temp.check_cms_reader() returns void language plpgsql security invoker set search_path='' as $$
begin
  perform id,slug,name,category,status,intro,challenge,approach,services,outcomes,
          hero_media_path,gallery,quote,seo_title,seo_description,sort_order,updated_at
    from public.projects where slug='qa-column-case' and status='published' and intro='Synthetic intro';
  if not found then raise exception '% lost published project access',current_user; end if;
  if exists (select id from public.projects where slug='qa-column-draft') then
    raise exception '% can see draft',current_user;
  end if;
  perform id,translation_group,locale,kind,pillar,slug,title,summary,body,seo_title,seo_description,
          status,event_starts_at,published_at,cover_media_path,cover_alt,updated_at from public.editorial_entries;
  perform id,slug,locale,name,role_title,bio,portrait_path,portrait_alt,sort_order,status from public.team_members;
  perform project_id,locale,name,category,intro,status,source_updated_at,seo_title,seo_description,media_copy,
          challenge,approach,services,outcomes,quote_text,quote_attribution,quote_role from public.project_translations;
  begin
    perform created_by from public.projects where slug='qa-column-case';
    raise exception '% can read created_by',current_user;
  exception when insufficient_privilege then null; end;
  begin
    perform updated_by from public.projects where slug='qa-column-case';
    raise exception '% can read updated_by',current_user;
  exception when insufficient_privilege then null; end;
  begin
    perform * from public.projects where slug='qa-column-case';
    raise exception '% can read a full project row',current_user;
  exception when insufficient_privilege then null; end;
end $$;

set local role anon;
select set_config('request.jwt.claims','{}',true);
select pg_temp.check_cms_reader();
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000019","user_metadata":{"role":"kikiz_admin"}}',true);
select pg_temp.check_cms_reader();
do $$ begin
  if exists (select 1 from public.project_audit_log) then raise exception 'ordinary user can read audit'; end if;
  update public.projects set status='draft' where slug='qa-column-case';
  if found then raise exception 'ordinary user can unpublish'; end if;
end $$;

select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000018","app_metadata":{"role":"kikiz_admin"}}',true);
do $$
declare pid uuid;
begin
  update public.projects set status='draft',updated_by=auth.uid() where slug='qa-column-case'
    returning id into strict pid;
  delete from public.projects where id=pid and status='draft' returning id into strict pid;
  if not exists (select 1 from public.project_audit_log where project_id=pid and action='delete' and actor_id=auth.uid())
    then raise exception 'manager deletion audit missing'; end if;
end $$;
rollback;
