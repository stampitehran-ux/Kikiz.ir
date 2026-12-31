-- Staged operational analytics only. No tracking identifiers or personal fields.
-- Invoker function preserves existing table RLS and explicitly requires manager.
create index kikiz_submissions_created_kind_idx on public.kikiz_submissions(created_at,kind);
create function public.kikiz_admin_analytics(p_days integer default 30)
returns jsonb language plpgsql stable security invoker set search_path='' as $$
declare
  end_day date := (now() at time zone 'Asia/Tehran')::date;
  start_day date;
  start_at timestamptz;
  end_at timestamptz;
  previous_at timestamptz;
  result jsonb;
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
  previous_at:=(start_day-p_days)::timestamp at time zone 'Asia/Tehran';
  with content_records as (
    select 'projects' as kind,status,
      status='published' and (not (seo_title ~ '[^[:space:]]') or not (seo_description ~ '[^[:space:]]')) as missing_seo
      from public.projects
    union all
    select kind,status,status='published' and (not (seo_title ~ '[^[:space:]]') or not (seo_description ~ '[^[:space:]]'))
      from public.editorial_entries
    union all
    select 'team',status,false from public.team_members
  ), content_counts as (
    select k.kind,
      count(r.kind) filter(where r.status='draft') as draft,
      count(r.kind) filter(where r.status='published') as published,
      count(r.kind) filter(where r.status='archived') as archived,
      case when k.kind='team' then null else count(r.kind) filter(where r.missing_seo) end as missing_seo
    from (values('projects'),('thinks'),('article'),('news'),('event'),('team')) k(kind)
    left join content_records r on r.kind=k.kind group by k.kind
  ), cohort as (
    select kind,status,created_at from public.kikiz_submissions where created_at>=previous_at and created_at<end_at
  ), submission_counts as (
    select k.kind,
      count(c.kind) filter(where c.created_at>=start_at) as total,
      count(c.kind) filter(where c.created_at<start_at) as previous_total,
      count(c.kind) filter(where c.created_at>=start_at and c.status='new') as new,
      count(c.kind) filter(where c.created_at>=start_at and c.status='under_review') as under_review,
      count(c.kind) filter(where c.created_at>=start_at and c.status='contacted') as contacted,
      count(c.kind) filter(where c.created_at>=start_at and c.status='closed') as closed
    from (values('collaboration'),('recruitment')) k(kind) left join cohort c on c.kind=k.kind group by k.kind
  ), daily_counts as (
    select (created_at at time zone 'Asia/Tehran')::date as day,
      count(*) filter(where kind='collaboration') as collaboration,
      count(*) filter(where kind='recruitment') as recruitment
    from cohort where created_at>=start_at group by 1
  ), days as (
    select start_day+i as day from generate_series(0,p_days-1) i
  )
  select jsonb_build_object(
    'days',p_days,'start_day',start_day,'end_exclusive',end_day,'as_of',now(),
    'content',(select jsonb_agg(to_jsonb(c) order by kind) from content_counts c),
    'submissions',(select jsonb_agg(to_jsonb(s) order by kind) from submission_counts s),
    'daily',(select jsonb_agg(jsonb_build_object('day',d.day,'collaboration',coalesce(c.collaboration,0),'recruitment',coalesce(c.recruitment,0)) order by d.day) from days d left join daily_counts c using(day))
  ) into result;
  return result;
end $$;
revoke all on function public.kikiz_admin_analytics(integer) from public,anon,authenticated,service_role;
grant execute on function public.kikiz_admin_analytics(integer) to authenticated;
