-- Disposable target only. The caller compares the original rows after rollback.
begin;
do $$ begin
  if inet_server_addr() is distinct from inet '127.0.0.1' or current_setting('data_directory') !~ '^/tmp/kikiz-recovery-[A-Za-z0-9]+/target/data$'
  then raise exception 'expected isolated restore target'; end if;
  if (select count(*) from pg_roles where rolname in ('anon','authenticated')
      and not rolcanlogin and not rolsuper and not rolbypassrls) <> 2
  then raise exception 'unsafe restored roles'; end if;
end $$;

create function pg_temp.assert_reader() returns void language plpgsql security invoker set search_path='' as $$
begin
  if (select array_agg(slug) from public.projects) is distinct from array['qa-recovery-public']
  then raise exception 'public project filter failed'; end if;
  perform set_config('storage.operation','storage.object.get_authenticated',true);
  if (select array_agg(name) from storage.objects) is distinct from array['qa-recovery/public.png']
  then raise exception 'private media boundary failed'; end if;
  perform set_config('storage.operation','storage.object.list',true);
  if exists (select from storage.objects) then raise exception 'bucket listing exposed'; end if;
  if has_column_privilege(current_user,'public.projects','created_by','select') or
     has_column_privilege(current_user,'public.projects','updated_by','select')
  then raise exception 'actor ID grants widened'; end if;
  begin
    perform updated_by from public.projects where status='published';
    raise exception 'actor read succeeded';
  exception when insufficient_privilege then null; end;
end $$;

set local role anon;
set local request.jwt.claims = '{}';
select pg_temp.assert_reader();
do $$ begin
  begin
    update public.projects set status='draft' where slug='qa-recovery-public';
    raise exception 'anon update allowed';
  exception when insufficient_privilege then null; end;
end $$;

set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-000000000024","user_metadata":{"role":"kikiz_admin"}}';
select pg_temp.assert_reader();
do $$ begin
  if exists (select from public.project_audit_log) then raise exception 'audit exposed'; end if;
  update public.projects set status='draft' where slug='qa-recovery-public';
  if found then raise exception 'ordinary user update allowed'; end if;
end $$;

set local request.jwt.claims = '{"sub":"00000000-0000-4000-8000-000000000023","app_metadata":{"role":"kikiz_admin"}}';
do $$ begin
  if (select count(*) from public.projects) <> 2 or (select count(*) from storage.objects) <> 2
  then raise exception 'manager lost private access'; end if;
  update public.projects set status='draft',updated_by=auth.uid() where slug='qa-recovery-public';
  if not found or not exists (select from public.project_audit_log where action='update' and actor_id=auth.uid())
  then raise exception 'manager update or audit failed'; end if;
end $$;

set local role anon;
set local request.jwt.claims = '{}';
set local storage.operation = 'storage.object.get_authenticated';
do $$ begin
  if exists (select from public.projects) or exists (select from storage.objects)
  then raise exception 'withdrawn content still public'; end if;
end $$;
rollback;
