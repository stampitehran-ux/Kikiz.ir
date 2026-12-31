begin;
insert into auth.users(id) values ('00000000-0000-4000-8000-000000000007');
insert into public.kikiz_traffic_daily(day,section,action,hits) values
 ((now() at time zone 'Asia/Tehran')::date-91,'home','view',1),
 ((now() at time zone 'Asia/Tehran')::date-7,'home','view',8),
 ((now() at time zone 'Asia/Tehran')::date-1,'home','view',2),
 ((now() at time zone 'Asia/Tehran')::date-1,'home','apply_link',1),
 ((now() at time zone 'Asia/Tehran')::date-8,'home','view',9);
set local role anon;
do $$ begin
 if has_table_privilege('anon','public.kikiz_traffic_daily','SELECT') or has_function_privilege('anon','public.record_kikiz_traffic(text,text)','EXECUTE') or has_function_privilege('anon','public.kikiz_admin_traffic(integer)','EXECUTE') then raise exception 'anonymous analytics grant';end if;
end $$;
reset role;
set local role service_role;
do $$ begin
 if public.record_kikiz_traffic('https://example.test/private','view') or public.record_kikiz_traffic('home',null) then raise exception 'unbounded taxonomy';end if;
 if not public.record_kikiz_traffic('home','view') or not public.record_kikiz_traffic('home','view') then raise exception 'collector failed';end if;
end $$;
reset role;
do $$ begin
 if exists(select 1 from public.kikiz_traffic_daily where day<(now() at time zone 'Asia/Tehran')::date-90) then raise exception 'retention failed';end if;
 if (select hits from public.kikiz_traffic_daily where day=(now() at time zone 'Asia/Tehran')::date and section='home' and action='view')<>2 then raise exception 'increment failed';end if;
end $$;
update private.traffic_quota set hits=599 where singleton;
set local role service_role;
do $$ begin
 if not public.record_kikiz_traffic('home','view') or public.record_kikiz_traffic('home','view') then raise exception 'quota failed';end if;
end $$;
reset role;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000007","user_metadata":{"role":"kikiz_admin"}}',true);
do $$ begin
 if exists(select 1 from public.kikiz_traffic_daily) or has_function_privilege('authenticated','public.record_kikiz_traffic(text,text)','EXECUTE') then raise exception 'forged admin or write grant';end if;
 begin perform public.kikiz_admin_traffic(7);raise exception 'ordinary account analytics';exception when insufficient_privilege then null;end;
end $$;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000007","app_metadata":{"role":"kikiz_admin"}}',true);
do $$ declare j jsonb;begin
 j:=public.kikiz_admin_traffic(7);
 if (j->>'recorded_days')::int<>2 or (select (x->>'hits')::int from jsonb_array_elements(j->'records') x where x->>'action'='view')<>10 then raise exception 'period or aggregation wrong %',j;end if;
 if (select (x->>'hits')::int from jsonb_array_elements(j->'records') x where x->>'action'='apply_link')<>1 then raise exception 'action counts wrong';end if;
 begin delete from public.kikiz_traffic_daily;raise exception 'manager write';exception when insufficient_privilege then null;end;
 begin perform public.kikiz_admin_traffic(9999);raise exception 'unbounded period';exception when invalid_parameter_value then null;end;
end $$;
reset role;
rollback;
