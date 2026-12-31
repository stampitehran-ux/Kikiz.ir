-- Private operational submissions. No public client direct writes or reads.
-- Public entry point will be an explicitly enabled, validated server handler.
create table public.kikiz_submissions (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('collaboration','recruitment')),
  locale text not null check (locale in ('fa','en','ar','zh')),
  full_name text not null check (char_length(btrim(full_name)) between 2 and 120),
  email text check (email is null or (char_length(email) between 3 and 254 and email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$')),
  phone text check (phone is null or phone ~ '^\+?[0-9]{7,15}$'),
  city text not null default '' check (char_length(city) <= 120),
  business_name text check (business_name is null or char_length(business_name) <= 160),
  discipline text check (discipline is null or discipline in ('culinary','service','bar','operations','creative','support')),
  experience_years integer check (experience_years is null or experience_years between 0 and 50),
  message text not null default '' check (char_length(message) <= 2000),
  privacy_version text not null check (privacy_version ~ '^[a-zA-Z0-9._-]{1,60}$'),
  consent_at timestamptz not null default now(),
  status text not null default 'new' check (status in ('new','under_review','contacted','closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint submission_contact_required check (email is not null or phone is not null),
  constraint submission_kind_fields check (
    (kind='collaboration' and discipline is null and experience_years is null and char_length(btrim(message)) >= 15)
    or (kind='recruitment' and discipline is not null and business_name is null)
  )
);
create index kikiz_submissions_queue_idx on public.kikiz_submissions(kind,status,created_at desc);
create trigger kikiz_submissions_updated before update on public.kikiz_submissions
  for each row execute function public.set_updated_at();

create table public.kikiz_submission_status_audit (
  id bigint generated always as identity primary key,
  submission_id uuid not null references public.kikiz_submissions(id) on delete cascade,
  actor_id uuid references auth.users(id) on delete set null,
  old_status text not null,
  new_status text not null,
  created_at timestamptz not null default now()
);
create index kikiz_submission_audit_idx on public.kikiz_submission_status_audit(submission_id,created_at desc);
create index kikiz_submission_audit_actor_idx on public.kikiz_submission_status_audit(actor_id);
create function private.audit_submission_status() returns trigger
  language plpgsql security definer set search_path='' as $$
begin
  if old.status is distinct from new.status then
    insert into public.kikiz_submission_status_audit(submission_id,actor_id,old_status,new_status)
    values(new.id,auth.uid(),old.status,new.status);
  end if;
  return new;
end $$;
revoke all on function private.audit_submission_status() from public,anon,authenticated;
create trigger kikiz_submission_status_changed after update on public.kikiz_submissions
  for each row execute function private.audit_submission_status();

alter table public.kikiz_submissions enable row level security;
alter table public.kikiz_submission_status_audit enable row level security;
revoke all on public.kikiz_submissions,public.kikiz_submission_status_audit from public,anon,authenticated,service_role;
grant select on public.kikiz_submissions,public.kikiz_submission_status_audit to authenticated;
grant update(status) on public.kikiz_submissions to authenticated;
-- Server can create only content fields; timestamps/status are defaults.
grant insert(kind,locale,full_name,email,phone,city,business_name,discipline,experience_years,message,privacy_version) on public.kikiz_submissions to service_role;
create policy "KIKIZ admins read submissions" on public.kikiz_submissions for select to authenticated using((select private.is_kikiz_admin()));
create policy "KIKIZ admins update submission status" on public.kikiz_submissions for update to authenticated using((select private.is_kikiz_admin())) with check((select private.is_kikiz_admin()));
create policy "KIKIZ admins read submission status audit" on public.kikiz_submission_status_audit for select to authenticated using((select private.is_kikiz_admin()));
-- No applicant data in audit beyond identifiers and lifecycle state. No public insert/delete.

-- Atomic throttling: global attempts, contact HMAC quotas, global accepted.
-- No raw IP/contact or CAPTCHA token is stored in this private operational table.
create table private.form_rate_windows (
  scope text not null check(scope in ('attempt','contact','accepted')),
  rate_key text not null,
  window_start timestamptz not null,
  hits integer not null check(hits>0),
  primary key(scope,rate_key)
);
alter table private.form_rate_windows enable row level security;
revoke all on private.form_rate_windows from public,anon,authenticated,service_role;
create function public.reserve_kikiz_form_slot(p_scope text,p_key text) returns boolean
  language plpgsql security definer set search_path='' as $$
declare bucket timestamptz; allowance integer; accepted boolean;
begin
  if p_scope='attempt' and p_key='global' then
    bucket:=date_bin(interval '10 minutes',clock_timestamp(),'2000-01-01'::timestamptz); allowance:=300;
  elsif p_scope='contact' and p_key ~ '^[0-9a-f]{64}$' then
    bucket:=date_bin(interval '1 hour',clock_timestamp(),'2000-01-01'::timestamptz); allowance:=3;
  elsif p_scope='accepted' and p_key='global' then
    bucket:=date_bin(interval '1 hour',clock_timestamp(),'2000-01-01'::timestamptz); allowance:=60;
  else
    return false;
  end if;
  insert into private.form_rate_windows(scope,rate_key,window_start,hits)
    values(p_scope,p_key,bucket,1)
  on conflict(scope,rate_key) do update
    set window_start=excluded.window_start,
        hits=case when private.form_rate_windows.window_start<excluded.window_start then 1 else private.form_rate_windows.hits+1 end
    where private.form_rate_windows.window_start<excluded.window_start or
      (private.form_rate_windows.window_start=excluded.window_start and private.form_rate_windows.hits<allowance)
  returning true into accepted;
  return coalesce(accepted,false);
end $$;
revoke all on function public.reserve_kikiz_form_slot(text,text) from public,anon,authenticated,service_role;
grant execute on function public.reserve_kikiz_form_slot(text,text) to service_role;
