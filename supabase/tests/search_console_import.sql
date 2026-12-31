begin;
insert into auth.users(id) values ('00000000-0000-4000-8000-000000000044');
do $$ begin
 if has_table_privilege('anon','private.kikiz_search_daily','SELECT') or has_function_privilege('anon','public.kikiz_import_search(jsonb)','EXECUTE') or has_function_privilege('service_role','public.kikiz_admin_search(integer)','EXECUTE') then raise exception 'unexpected grants';end if;
end $$;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000044","user_metadata":{"role":"kikiz_admin"}}',true);
do $$ begin
 begin perform public.kikiz_admin_search(7);raise exception 'non-manager report';exception when insufficient_privilege then null;end;
 begin perform public.kikiz_import_search('[]');raise exception 'non-manager write';exception when insufficient_privilege then null;end;
end $$;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000044","app_metadata":{"role":"kikiz_admin"}}',true);
do $$ declare j jsonb; d date:=(now() at time zone 'America/Los_Angeles')::date-3;
begin
 j:=public.kikiz_admin_search(7);
 if j->'records'<>'[]'::jsonb or j->'imported_at'<>'null'::jsonb then raise exception 'empty data fabricated %',j;end if;
 j:=public.kikiz_import_search(jsonb_build_array(jsonb_build_object('day',d-7,'clicks',2,'impressions',20),jsonb_build_object('day',d-1,'clicks',0,'impressions',0)));
 if j->>'imported'<>'2' then raise exception 'import not confirmed';end if;
 j:=public.kikiz_admin_search(7);
 if j->>'timezone'<>'America/Los_Angeles' or j->>'source'<>'manager_import' or jsonb_array_length(j->'records')<>2 or (j->>'end_exclusive')::date<>d then raise exception 'period mismatch %',j;end if;
 perform public.kikiz_import_search(jsonb_build_array(jsonb_build_object('day',d-7,'clicks',5,'impressions',20)));
 if (select clicks from private.kikiz_search_daily where day=d-7)<>5 then raise exception 'upsert failed';end if;
 begin perform public.kikiz_import_search(jsonb_build_array(jsonb_build_object('day',d-2,'clicks',4,'impressions',20),jsonb_build_object('day',d-2,'clicks',5,'impressions',20)));raise exception 'duplicate accepted';exception when invalid_parameter_value then null;end;
 if exists(select from private.kikiz_search_daily where day=d-2) then raise exception 'partial import';end if;
 begin perform public.kikiz_import_search(jsonb_build_array(jsonb_build_object('day',d,'clicks',4,'impressions',20)));raise exception 'recent day accepted';exception when invalid_parameter_value then null;end;
 begin perform public.kikiz_import_search(jsonb_build_array(jsonb_build_object('day',d-180-1,'clicks',4,'impressions',20)));raise exception 'old day accepted';exception when invalid_parameter_value then null;end;
 begin perform public.kikiz_import_search(jsonb_build_array(jsonb_build_object('day',d-2,'clicks',21,'impressions',20)));raise exception 'invalid CTR';exception when invalid_parameter_value then null;end;
 begin perform public.kikiz_import_search(jsonb_build_array(jsonb_build_object('day',d-2,'clicks',3,'impressions',20,'query','private')));raise exception 'extra dimension accepted';exception when invalid_parameter_value then null;end;
 begin perform public.kikiz_import_search(jsonb_build_array(jsonb_build_object('day',d-2,'clicks','3','impressions',20)));raise exception 'string count accepted';exception when invalid_parameter_value then null;end;
 begin perform public.kikiz_admin_search(999);raise exception 'unbounded period';exception when invalid_parameter_value then null;end;
 begin delete from private.kikiz_search_daily;raise exception 'manager deletion';exception when insufficient_privilege then null;end;
end $$;
reset role;
rollback;
