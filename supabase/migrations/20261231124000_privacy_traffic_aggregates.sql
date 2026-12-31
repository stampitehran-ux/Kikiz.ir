-- Staged, disabled-by-default collector. No visitor IDs, IP, URL, referrer or raw events.
create table public.kikiz_traffic_daily(
  day date not null,
  section text not null check(section in ('home','about','services','projects','project_detail','thinks','articles','news','events','team','talent','apply','collaborate')),
  action text not null check(action in ('view','apply_link','collaborate_link')),
  hits bigint not null check(hits>0),
  primary key(day,section,action)
);
alter table public.kikiz_traffic_daily enable row level security;
revoke all on public.kikiz_traffic_daily from public,anon,authenticated,service_role;
grant select on public.kikiz_traffic_daily to authenticated;
create policy "KIKIZ managers read traffic aggregates" on public.kikiz_traffic_daily
 for select to authenticated using((select private.is_kikiz_admin()));

create table private.traffic_quota(
  singleton boolean primary key default true check(singleton),
  bucket timestamptz not null,
  hits integer not null check(hits between 1 and 600)
);
alter table private.traffic_quota enable row level security;
revoke all on private.traffic_quota from public,anon,authenticated,service_role;
-- A server-only atomic bounded counter, no direct browser grants. The caller's
-- credentials are validated by the Edge service before invoking this function.
create function public.record_kikiz_traffic(p_section text,p_action text)
returns boolean language plpgsql security definer set search_path='' as $$
declare today date := (now() at time zone 'Asia/Tehran')::date;
  current_bucket timestamptz := date_bin(interval '10 minutes',clock_timestamp(),'2000-01-01'::timestamptz);
  reserved boolean;
begin
  if p_section is null or p_action is null or p_section not in ('home','about','services','projects','project_detail','thinks','articles','news','events','team','talent','apply','collaborate')
    or p_action not in ('view','apply_link','collaborate_link') then return false;end if;
  insert into private.traffic_quota(singleton,bucket,hits) values(true,current_bucket,1)
  on conflict(singleton) do update set
    bucket=excluded.bucket,hits=case when private.traffic_quota.bucket<excluded.bucket then 1 else private.traffic_quota.hits+1 end
  where private.traffic_quota.bucket<excluded.bucket or (private.traffic_quota.bucket=excluded.bucket and private.traffic_quota.hits<600)
  returning true into reserved;
  if not coalesce(reserved,false) then return false;end if;
  -- Keep at most current day plus the last 90 complete days. Purge on
  -- successful collection; a scheduled deletion when disabled is a release gate.
  delete from public.kikiz_traffic_daily where day<today-90;
  insert into public.kikiz_traffic_daily(day,section,action,hits) values(today,p_section,p_action,1)
  on conflict(day,section,action) do update set hits=public.kikiz_traffic_daily.hits+1;
  return true;
end $$;
revoke all on function public.record_kikiz_traffic(text,text) from public,anon,authenticated,service_role;
grant execute on function public.record_kikiz_traffic(text,text) to service_role;
create function public.kikiz_admin_traffic(p_days integer default 30)
returns jsonb language plpgsql stable security invoker set search_path='' as $$
declare today date := (now() at time zone 'Asia/Tehran')::date;
begin
 if auth.uid() is null or not coalesce(private.is_kikiz_admin(),false) then raise exception 'manager access required' using errcode='42501';end if;
 if p_days is null or p_days not in (7,30,90) then raise exception 'invalid reporting period' using errcode='22023';end if;
 return jsonb_build_object('days',p_days,'start_day',today-p_days,'end_exclusive',today,
   'records',(select coalesce(jsonb_agg(to_jsonb(t) order by t.section,t.action),'[]'::jsonb) from (
     select section,action,sum(hits)::bigint as hits
     from public.kikiz_traffic_daily where day>=today-p_days and day<today
     group by section,action)t),
   'recorded_days',(select count(distinct day) from public.kikiz_traffic_daily where day>=today-p_days and day<today));
end $$;
revoke all on function public.kikiz_admin_traffic(integer) from public,anon,authenticated,service_role;
grant execute on function public.kikiz_admin_traffic(integer) to authenticated;
