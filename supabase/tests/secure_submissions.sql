begin;
insert into auth.users(id) values ('00000000-0000-4000-8000-000000000005');
-- Public and forged admin are denied even before RLS on direct insert.
set local role anon;
do $$ begin
  if has_table_privilege('anon','public.kikiz_submissions','SELECT') or has_table_privilege('anon','public.kikiz_submissions','INSERT') then raise exception 'anonymous grant'; end if;
  if has_function_privilege('anon','public.reserve_kikiz_form_slot(text,text)','EXECUTE') then raise exception 'anon limiter RPC'; end if;
end $$;
reset role;
set local role service_role;
insert into public.kikiz_submissions(kind,locale,full_name,email,city,business_name,message,privacy_version)
values('collaboration','fa','QA business','qa@example.test','QA city','QA enterprise','Synthetic project inquiry only','qa-policy');
insert into public.kikiz_submissions(kind,locale,full_name,phone,discipline,experience_years,message,privacy_version)
values('recruitment','en','QA candidate','+12025550123','culinary',3,'','qa-policy');
do $$ declare k text:=repeat('a',64);
begin
  if not public.reserve_kikiz_form_slot('contact',k) or not public.reserve_kikiz_form_slot('contact',k) or not public.reserve_kikiz_form_slot('contact',k) or public.reserve_kikiz_form_slot('contact',k) then raise exception 'rate limiter quota wrong';end if;
  if public.reserve_kikiz_form_slot('contact','raw-contact') or public.reserve_kikiz_form_slot('unknown','global') then raise exception 'invalid rate key accepted';end if;
  if not public.reserve_kikiz_form_slot('attempt','global') or not public.reserve_kikiz_form_slot('accepted','global') then raise exception 'global rate guard failed';end if;
  begin
    insert into public.kikiz_submissions(kind,locale,full_name,email,message,privacy_version) values('recruitment','fa','QA invalid','qa@example.test','test','qa-policy');
    raise exception 'missing discipline accepted';
  exception when check_violation then null;end;
  begin
    insert into public.kikiz_submissions(kind,locale,full_name,email,message,privacy_version,status) values('collaboration','fa','QA invalid','qa@example.test','Synthetic long message','qa-policy','closed');
    raise exception 'server insert arbitrary status allowed';
  exception when insufficient_privilege then null;end;
end $$;
reset role;
set local role authenticated;
select set_config('request.jwt.claims','{"user_metadata":{"role":"kikiz_admin"}}',true);
do $$ begin
  if exists(select 1 from public.kikiz_submissions) then raise exception 'forged admin read';end if;
  if has_function_privilege('authenticated','public.reserve_kikiz_form_slot(text,text)','EXECUTE') then raise exception 'authenticated limiter execute';end if;
end $$;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000005","app_metadata":{"role":"kikiz_admin"}}',true);
do $$ begin
  if (select count(*) from public.kikiz_submissions where status='new')<>2 then raise exception 'admin queue missing';end if;
  begin
    update public.kikiz_submissions set email='tampered@example.test';
    raise exception 'admin arbitrary PII update allowed';
  exception when insufficient_privilege then null;end;
end $$;
update public.kikiz_submissions set status='under_review' where kind='recruitment';
do $$ begin
  if (select count(*) from public.kikiz_submission_status_audit where old_status='new' and new_status='under_review')<>1 then raise exception 'status audit failed';end if;
end $$;
reset role;
rollback;
