-- Isolated regression fixtures. All data is fictional test-only and rolled back.
begin;
insert into auth.users(id) values ('00000000-0000-4000-8000-000000000001');
insert into public.projects(slug,name,status,intro) values ('qa-published-project','QA fixture','published','QA fixture introduction');
insert into public.editorial_entries(kind,pillar,slug,title,summary,body,status)
values ('thinks','perspective','qa-public-thinks','QA title','QA summary','QA body','published'),
       ('thinks','trend-radar','qa-private-thinks','','','','draft');

set local role anon;
do $$
begin
  if (select count(*) from public.projects) <> 1 then raise exception 'anonymous projects read failed'; end if;
  if (select count(*) from public.editorial_entries) <> 1 then raise exception 'anonymous editorial read leaked a draft'; end if;
  if exists(select from public.editorial_entries where status <> 'published') then raise exception 'draft leak'; end if;
  begin
    insert into public.editorial_entries(kind,slug) values ('article','qa-anon-write');
    raise exception 'anonymous write succeeded';
  exception when insufficient_privilege then null;
  end;
  begin
    perform count(*) from public.editorial_audit_log;
    raise exception 'anonymous audit read succeeded';
  exception when insufficient_privilege then null;
  end;
end; $$;
reset role;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000001","user_metadata":{"role":"kikiz_admin"}}', true);
do $$
declare affected integer;
begin
  if (select count(*) from public.editorial_entries) <> 1 then raise exception 'non-admin draft visibility'; end if;
  if (select count(*) from public.projects) <> 1 then raise exception 'non-admin project draft visibility'; end if;
  begin
    insert into public.editorial_entries(kind,slug) values ('article','qa-nonadmin-write');
    raise exception 'non-admin write succeeded';
  exception when insufficient_privilege then null;
  end;
  update public.editorial_entries set title='not permitted' where slug='qa-public-thinks';
  get diagnostics affected = row_count;
  if affected <> 0 then raise exception 'non-admin update succeeded'; end if;
  delete from public.editorial_entries where slug='qa-public-thinks';
  get diagnostics affected = row_count;
  if affected <> 0 then raise exception 'non-admin delete succeeded'; end if;
  if (select count(*) from public.editorial_audit_log) <> 0 then raise exception 'non-admin audit leak'; end if;
end; $$;

select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000001","app_metadata":{"role":"kikiz_admin"}}', true);
do $$
declare entry uuid;
begin
  if (select count(*) from public.editorial_entries) <> 2 then raise exception 'admin draft read failed'; end if;
  if (select count(*) from public.projects) <> 14 then raise exception 'admin project read failed'; end if;
  begin
    insert into public.editorial_entries(kind,pillar,slug) values ('thinks',null,'qa-invalid-pillar');
    raise exception 'invalid pillar accepted';
  exception when check_violation then null;
  end;
  begin
    insert into public.editorial_entries(kind,pillar,slug,status)
      values ('thinks','the-why-behind','qa-empty-publish','published');
    raise exception 'empty publish accepted';
  exception when check_violation then null;
  end;
  begin
    insert into public.editorial_entries(kind,slug,title,summary,body,status)
      values ('event','qa-invalid-event','Title','Summary','Body','published');
    raise exception 'event without date published';
  exception when check_violation then null;
  end;
  insert into public.editorial_entries(kind,pillar,slug,title) values
    ('thinks','interactive-insights','qa-admin-draft','QA') returning id into entry;
  update public.editorial_entries set summary='QA summary', body='QA body', status='published' where id=entry;
  if (select published_at from public.editorial_entries where id=entry) is null then raise exception 'publish timestamp missing'; end if;
  update public.editorial_entries set status='archived' where id=entry;
  if (select published_at from public.editorial_entries where id=entry) is not null then raise exception 'archive kept public timestamp'; end if;
  delete from public.editorial_entries where id=entry;
  if (select count(*) from public.editorial_audit_log where entry_id=entry) <> 4 then raise exception 'audit lifecycle incomplete'; end if;
  if exists(select from public.editorial_audit_log where entry_id=entry and actor_id is distinct from auth.uid()) then
    raise exception 'audit actor mismatch';
  end if;
end; $$;
reset role;
rollback;
