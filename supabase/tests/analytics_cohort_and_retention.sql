begin;
insert into auth.users(id) values ('00000000-0000-4000-8000-000000000033');
-- Two mature collaboration requests: one contacted twice within 7 days, the
-- other contacted after 7 days; one recent request is excluded entirely.
insert into public.kikiz_submissions(id,kind,locale,full_name,email,message,privacy_version,created_at,status)
select id::uuid,'collaboration','fa','Synthetic QA','qa@example.test','Synthetic QA inquiry only','qa',
 ((now() at time zone 'Asia/Tehran')::date-offset_day)::timestamp at time zone 'Asia/Tehran',status
from (values
 ('00000000-0000-4000-8000-000000000031',10,'closed'),
 ('00000000-0000-4000-8000-000000000032',11,'contacted'),
 ('00000000-0000-4000-8000-000000000034',3,'contacted'),
 ('00000000-0000-4000-8000-000000000035',12,'closed'),
 ('00000000-0000-4000-8000-000000000036',14,'contacted'),
 ('00000000-0000-4000-8000-000000000037',7,'contacted')
) f(id,offset_day,status);
-- Earliest day inclusive (-14), end exclusive (-7); exact 168h inclusive.
insert into public.kikiz_submission_status_audit(submission_id,old_status,new_status,created_at)
select s.id,'under_review','contacted',s.created_at+delay
from (values
 ('00000000-0000-4000-8000-000000000031',interval '1 hour'),
 ('00000000-0000-4000-8000-000000000031',interval '2 hours'),
 ('00000000-0000-4000-8000-000000000032',interval '168 hours 1 second'),
 ('00000000-0000-4000-8000-000000000034',interval '1 hour'),
 ('00000000-0000-4000-8000-000000000036',interval '168 hours'),
 ('00000000-0000-4000-8000-000000000037',interval '1 hour')
) e(id,delay) join public.kikiz_submissions s on s.id=e.id::uuid;
insert into public.kikiz_traffic_daily(day,section,action,hits) values
 ((now() at time zone 'Asia/Tehran')::date-91,'home','view',3),
 ((now() at time zone 'Asia/Tehran')::date-90,'home','view',2);
do $$ begin
 if private.purge_kikiz_traffic()<>1 then raise exception 'independent retention not applied';end if;
 if private.purge_kikiz_traffic()<>0 then raise exception 'retention not idempotent';end if;
 if not exists(select 1 from public.kikiz_traffic_daily where day=(now() at time zone 'Asia/Tehran')::date-90) then raise exception 'retention boundary incorrect';end if;
 if exists(select 1 from public.kikiz_traffic_daily where day<(now() at time zone 'Asia/Tehran')::date-90) then raise exception 'expired rows retained';end if;
 if has_function_privilege('anon','private.purge_kikiz_traffic()','EXECUTE') or has_function_privilege('authenticated','private.purge_kikiz_traffic()','EXECUTE') or has_function_privilege('service_role','private.purge_kikiz_traffic()','EXECUTE') then raise exception 'maintenance privilege leak';end if;
 if has_function_privilege('anon','public.kikiz_admin_followup(integer)','EXECUTE') or has_function_privilege('service_role','public.kikiz_admin_followup(integer)','EXECUTE') then raise exception 'report privilege leak';end if;
end $$;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000033","user_metadata":{"role":"kikiz_admin"}}',true);
do $$ begin
 begin perform public.kikiz_admin_followup(7);raise exception 'forged admin report';exception when insufficient_privilege then null;end;
end $$;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000033","app_metadata":{"role":"kikiz_admin"}}',true);
do $$ declare j jsonb;
begin
 j:=public.kikiz_admin_followup(7);
 if j->>'observation_days'<>'7' or (j->>'end_exclusive')::date<>(now() at time zone 'Asia/Tehran')::date-7 then raise exception 'wrong cohort maturity %',j;end if;
 if not exists(select 1 from jsonb_array_elements(j->'records') x where x->>'kind'='collaboration' and x->>'received'='4' and x->>'contacted_within_7d'='2') then raise exception 'wrong aligned result %',j;end if;
 if not exists(select 1 from jsonb_array_elements(j->'records') x where x->>'kind'='recruitment' and x->>'received'='0' and x->>'contacted_within_7d'='0') then raise exception 'wrong empty cohort %',j;end if;
 begin perform public.kikiz_admin_followup(1);raise exception 'wrong period accepted';exception when invalid_parameter_value then null;end;
end $$;
reset role;
rollback;
