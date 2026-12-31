-- Staged only. No hosted cron creation or additional tracking identifiers.
-- Independent, database-owner-only maintenance, also usable while collector off.
create function private.purge_kikiz_traffic() returns bigint
language plpgsql security invoker set search_path='' as $$
declare deleted bigint;
begin
 delete from public.kikiz_traffic_daily
 where day < (now() at time zone 'Asia/Tehran')::date - 90;
 get diagnostics deleted = row_count;
 return deleted;
end $$;
revoke all on function private.purge_kikiz_traffic() from public,anon,authenticated,service_role;

-- A fixed seven-day follow-up window. The newest seven complete Tehran days
-- are excluded from the intake cohort to avoid right-censoring. Each request
-- contributes at most one numerator event. Closed != contacted; no sale/hire.
create function public.kikiz_admin_followup(p_days integer default 30)
returns jsonb language plpgsql stable security invoker set search_path='' as $$
declare
 end_day date := (now() at time zone 'Asia/Tehran')::date - 7;
 start_day date;
 start_at timestamptz;
 end_at timestamptz;
begin
 if auth.uid() is null or not coalesce(private.is_kikiz_admin(),false) then
  raise exception 'manager access required' using errcode='42501';
 end if;
 if p_days is null or p_days not in (7,30,90) then
  raise exception 'invalid reporting period' using errcode='22023';
 end if;
 start_day:=end_day-p_days;
 start_at:=start_day::timestamp at time zone 'Asia/Tehran';
 end_at:=end_day::timestamp at time zone 'Asia/Tehran';
 return jsonb_build_object('days',p_days,'start_day',start_day,'end_exclusive',end_day,
  'observation_days',7,
  'records',(select jsonb_agg(to_jsonb(t) order by kind) from (
    select k.kind,count(s.id)::bigint as received,
      count(s.id) filter(where exists(
        select 1 from public.kikiz_submission_status_audit a
        where a.submission_id=s.id and a.new_status='contacted'
          and a.created_at>=s.created_at and a.created_at<=s.created_at+interval '168 hours'
      ))::bigint as contacted_within_7d
    from (values('collaboration'),('recruitment')) k(kind)
    left join public.kikiz_submissions s on s.kind=k.kind
      and s.created_at>=start_at and s.created_at<end_at
    group by k.kind
  ) t));
end $$;
revoke all on function public.kikiz_admin_followup(integer) from public,anon,authenticated,service_role;
grant execute on function public.kikiz_admin_followup(integer) to authenticated;
