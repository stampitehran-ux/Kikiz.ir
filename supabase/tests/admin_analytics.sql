begin;
insert into auth.users(id) values ('00000000-0000-4000-8000-000000000006');
insert into public.kikiz_submissions(kind,locale,full_name,email,message,privacy_version,created_at,status)
select 'collaboration','fa','QA PRIVATE NAME','private@example.test','QA private request lorem','qa-policy',
  ((now() at time zone 'Asia/Tehran')::date-offset_day)::timestamp at time zone 'Asia/Tehran',
  case when offset_day=1 then 'contacted' else 'new' end
from (values(0),(1),(7),(8),(14),(15)) d(offset_day);
insert into public.kikiz_submissions(kind,locale,full_name,email,discipline,privacy_version,created_at,status)
values('recruitment','fa','QA PRIVATE CANDIDATE','private@example.test','bar','qa-policy',
  (((now() at time zone 'Asia/Tehran')::date-2)::timestamp at time zone 'Asia/Tehran'),'under_review');
insert into public.editorial_entries(kind,pillar,locale,slug,title,summary,body,status)
values('thinks','perspective','fa','qa-analytics-article','QA','QA','QA','published');
set local role anon;
do $$ begin
  if has_function_privilege('anon','public.kikiz_admin_analytics(integer)','EXECUTE') then raise exception 'anonymous RPC grant';end if;
end $$;
reset role;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000006","user_metadata":{"role":"kikiz_admin"}}',true);
do $$ begin
  begin perform public.kikiz_admin_analytics(7);raise exception 'forged admin analytics allowed';
  exception when insufficient_privilege then null;end;
end $$;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000006","app_metadata":{"role":"kikiz_admin"}}',true);
do $$ declare j jsonb; c jsonb; r jsonb; t jsonb;
begin
  j:=public.kikiz_admin_analytics(7);
  select x into c from jsonb_array_elements(j->'submissions') x where x->>'kind'='collaboration';
  select x into r from jsonb_array_elements(j->'submissions') x where x->>'kind'='recruitment';
  select x into t from jsonb_array_elements(j->'content') x where x->>'kind'='thinks';
  if (c->>'total')::int<>2 or (c->>'previous_total')::int<>2 or (c->>'contacted')::int<>1 or (c->>'new')::int<>1 then raise exception 'collaboration cohort boundary wrong %',c;end if;
  if (r->>'total')::int<>1 or (r->>'under_review')::int<>1 then raise exception 'recruitment cohort wrong %',r;end if;
  if (t->>'published')::int<>1 or (t->>'missing_seo')::int<>1 then raise exception 'content SEO counts wrong %',t;end if;
  if jsonb_array_length(j->'daily')<>7 or (select sum((x->>'collaboration')::int) from jsonb_array_elements(j->'daily') x)<>2 then raise exception 'daily counts wrong';end if;
  if j::text like '%PRIVATE%' or j::text like '%@example.test%' then raise exception 'PII in analytics';end if;
  if jsonb_array_length(public.kikiz_admin_analytics(90)->'daily')<>90 then raise exception '90 days wrong';end if;
  begin perform public.kikiz_admin_analytics(100000);raise exception 'unbounded period accepted';
  exception when invalid_parameter_value then null;end;
  begin perform public.kikiz_admin_analytics(null);raise exception 'null period accepted';
  exception when invalid_parameter_value then null;end;
end $$;
reset role;
rollback;
