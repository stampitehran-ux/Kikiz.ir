-- Optional manager-supplied daily property-level Search Console export.
-- No connection, credentials, query strings, URLs or actual import here.
create table private.kikiz_search_daily(
 day date primary key check(day>=date '2000-01-01'),
 clicks bigint not null check(clicks between 0 and 1000000000),
 impressions bigint not null check(impressions between clicks and 1000000000),
 imported_at timestamptz not null default now()
);
alter table private.kikiz_search_daily enable row level security;
revoke all on private.kikiz_search_daily from public,anon,authenticated,service_role;
grant select on private.kikiz_search_daily to authenticated;
grant insert(day,clicks,impressions),update(clicks,impressions,imported_at) on private.kikiz_search_daily to authenticated;
create policy "manager reads search totals" on private.kikiz_search_daily for select to authenticated
 using((select private.is_kikiz_admin()));
create policy "manager inserts search totals" on private.kikiz_search_daily for insert to authenticated
 with check((select private.is_kikiz_admin()) and day >= (now() at time zone 'America/Los_Angeles')::date-183 and day < (now() at time zone 'America/Los_Angeles')::date-3);
create policy "manager updates search totals" on private.kikiz_search_daily for update to authenticated
 using((select private.is_kikiz_admin()) and day >= (now() at time zone 'America/Los_Angeles')::date-183 and day < (now() at time zone 'America/Los_Angeles')::date-3)
 with check((select private.is_kikiz_admin()) and day >= (now() at time zone 'America/Los_Angeles')::date-183 and day < (now() at time zone 'America/Los_Angeles')::date-3);

create function public.kikiz_import_search(p_rows jsonb) returns jsonb
language plpgsql security invoker set search_path='' as $$
declare r jsonb; d date; c bigint; i bigint; seen date[]:=array[]::date[];
 end_day date := (now() at time zone 'America/Los_Angeles')::date-3;
begin
 if auth.uid() is null or not coalesce(private.is_kikiz_admin(),false) then raise exception 'manager access required' using errcode='42501';end if;
 if p_rows is null or jsonb_typeof(p_rows)<>'array' then raise exception 'invalid import' using errcode='22023';end if;
 if jsonb_array_length(p_rows) not between 1 and 90 or octet_length(p_rows::text)>24000 then raise exception 'invalid import size' using errcode='22023';end if;
 -- Validate entire batch before writing any rows (also atomically in one RPC).
 for r in select value from jsonb_array_elements(p_rows) loop
  if jsonb_typeof(r)<>'object' then raise exception 'invalid row' using errcode='22023';end if;
  if not (r ?& array['day','clicks','impressions']) or (select count(*) from jsonb_object_keys(r))<>3
    or jsonb_typeof(r->'day')<>'string' or jsonb_typeof(r->'clicks')<>'number' or jsonb_typeof(r->'impressions')<>'number'
    or (r->>'day') !~ '^\d{4}-\d{2}-\d{2}$' or (r->>'clicks') !~ '^[0-9]{1,10}$' or (r->>'impressions') !~ '^[0-9]{1,10}$'
  then raise exception 'invalid row' using errcode='22023';end if;
  d:=(r->>'day')::date;c:=(r->>'clicks')::bigint;i:=(r->>'impressions')::bigint;
  if d<end_day-180 or d>=end_day or d=any(seen) or c>i or i>1000000000 then raise exception 'invalid or duplicate day' using errcode='22023';end if;
  seen:=array_append(seen,d);
 end loop;
 insert into private.kikiz_search_daily(day,clicks,impressions)
 select (r.value->>'day')::date,(r.value->>'clicks')::bigint,(r.value->>'impressions')::bigint
 from jsonb_array_elements(p_rows) r(value)
 order by (r.value->>'day')::date
 on conflict(day) do update set clicks=excluded.clicks,impressions=excluded.impressions,imported_at=now();
 return jsonb_build_object('source','manager_import','imported',cardinality(seen));
end $$;
revoke all on function public.kikiz_import_search(jsonb) from public,anon,authenticated,service_role;
grant execute on function public.kikiz_import_search(jsonb) to authenticated;

create function public.kikiz_admin_search(p_days integer default 30) returns jsonb
language plpgsql stable security invoker set search_path='' as $$
declare end_day date := (now() at time zone 'America/Los_Angeles')::date-3;
begin
 if auth.uid() is null or not coalesce(private.is_kikiz_admin(),false) then raise exception 'manager access required' using errcode='42501';end if;
 if p_days is null or p_days not in (7,30,90) then raise exception 'invalid reporting period' using errcode='22023';end if;
 return jsonb_build_object('days',p_days,'source','manager_import','timezone','America/Los_Angeles',
 'start_day',end_day-p_days,'end_exclusive',end_day,
 'records',(select coalesce(jsonb_agg(jsonb_build_object('day',day,'clicks',clicks,'impressions',impressions) order by day),'[]'::jsonb) from private.kikiz_search_daily where day>=end_day-p_days and day<end_day),
 'imported_at',(select max(imported_at) from private.kikiz_search_daily where day>=end_day-p_days and day<end_day));
end $$;
revoke all on function public.kikiz_admin_search(integer) from public,anon,authenticated,service_role;
grant execute on function public.kikiz_admin_search(integer) to authenticated;
