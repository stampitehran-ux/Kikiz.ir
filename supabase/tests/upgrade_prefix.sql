-- CI fixture for the last historically documented development prefix.
-- Never run this against a hosted database.
\set ON_ERROR_STOP on
do $$
begin
  if current_database() <> 'kikiz_test' then
    raise exception 'Disposable CI database required';
  end if;
end
$$;
\if :seed_prefix
insert into auth.users (id) values ('00000000-0000-4000-8000-000000000241');
insert into public.projects (id, slug, name, intro, created_by, updated_by)
values ('00000000-0000-4000-8000-000000000242', 'qa-prefix-project',
  'QA prefix project', 'Synthetic prefix fixture',
  '00000000-0000-4000-8000-000000000241', '00000000-0000-4000-8000-000000000241');
\else
begin;
do $$
begin
  if not exists (select 1 from public.projects
    where id='00000000-0000-4000-8000-000000000242'
      and name='QA prefix project' and intro='Synthetic prefix fixture' and status='draft'
      and created_by='00000000-0000-4000-8000-000000000241'
      and updated_by='00000000-0000-4000-8000-000000000241') then
    raise exception 'Synthetic prefix record changed during upgrade';
  end if;
end
$$;
set local role anon;
do $$
begin
  if exists (select id from public.projects where slug='qa-prefix-project') then
    raise exception 'Anonymous access to prefix draft';
  end if;
  if has_column_privilege(current_user,'public.projects','created_by','SELECT') or
     has_column_privilege(current_user,'public.projects','updated_by','SELECT') then
    raise exception 'Anonymous actor columns after upgrade';
  end if;
end
$$;
reset role;
delete from public.projects where id='00000000-0000-4000-8000-000000000242';
delete from public.project_audit_log where project_id='00000000-0000-4000-8000-000000000242';
delete from auth.users where id='00000000-0000-4000-8000-000000000241';
commit;
\endif
