-- No new access to the existing private schema.
create schema kikiz_form_guard;
revoke all on schema kikiz_form_guard from public, anon, authenticated, service_role;
grant usage on schema kikiz_form_guard to service_role;
create table kikiz_form_guard.issuance (
  singleton boolean primary key default true check(singleton),
  window_start timestamptz not null,
  hits integer not null check(hits between 1 and 300)
);
create table kikiz_form_guard.used_proofs (
  nonce text primary key check(nonce ~ '^[0-9a-f]{32}$'),
  expires_at timestamptz not null
);
create index kikiz_proof_expiry on kikiz_form_guard.used_proofs(expires_at);
alter table kikiz_form_guard.issuance enable row level security;
alter table kikiz_form_guard.used_proofs enable row level security;
revoke all on kikiz_form_guard.issuance, kikiz_form_guard.used_proofs from public, anon, authenticated, service_role;
grant select, insert, update on kikiz_form_guard.issuance to service_role;
grant select, insert, delete on kikiz_form_guard.used_proofs to service_role;

-- Independent quota before generating proof. Only prune expired random nonces.
create function public.reserve_kikiz_altcha() returns boolean
  language plpgsql security invoker set search_path='' as $$
declare
  bucket timestamptz := date_bin(interval '10 minutes',clock_timestamp(),'2000-01-01 UTC'::timestamptz);
begin
  insert into kikiz_form_guard.issuance as quota (window_start,hits) values(bucket,1)
    on conflict(singleton) do update set window_start=excluded.window_start,
      hits=case when quota.window_start<excluded.window_start then 1 else quota.hits+1 end
    where quota.window_start<excluded.window_start
      or (quota.window_start=excluded.window_start and quota.hits<300);
  if not found then return false; end if;
  delete from kikiz_form_guard.used_proofs where nonce in (
    select nonce from kikiz_form_guard.used_proofs where expires_at<=statement_timestamp()
      order by expires_at limit 16
  );
  return true;
end $$;

-- Only the Edge service supplies verified proofs. In one transaction claim the
-- signed nonce, reserve quotas and insert validated fields. Concurrent claims
-- wait on the unique key. Never persist the token with an application.
create function public.submit_kikiz_altcha(
  p_nonce text, p_expires_at bigint, p_contact_keys text[], p_submission jsonb
) returns text language plpgsql security invoker set search_path='' as $$
declare
  deadline timestamptz := to_timestamp(p_expires_at);
  contact_key text;
  item public.kikiz_submissions;
begin
  if p_nonce is null or p_nonce !~ '^[0-9a-f]{32}$' or deadline is null
     or deadline<=clock_timestamp() or deadline>clock_timestamp()+interval '180 seconds'
  then return 'captcha_invalid'; end if;
  insert into kikiz_form_guard.used_proofs(nonce,expires_at) values(p_nonce,deadline)
    on conflict(nonce) do nothing;
  if not found or deadline<=clock_timestamp() then return 'captcha_invalid'; end if;
  item := jsonb_populate_record(null::public.kikiz_submissions,p_submission);
  if p_contact_keys is null or cardinality(p_contact_keys) not between 1 and 2
     or cardinality(p_contact_keys)<>num_nonnulls(item.email,item.phone)
  then return 'rate_limited'; end if;
  foreach contact_key in array p_contact_keys loop
    if not public.reserve_kikiz_form_slot('contact',contact_key) then return 'rate_limited'; end if;
  end loop;
  if not public.reserve_kikiz_form_slot('accepted','global') then return 'rate_limited'; end if;
  if deadline<=clock_timestamp() then return 'captcha_invalid'; end if;
  insert into public.kikiz_submissions(
    kind,locale,full_name,email,phone,city,business_name,discipline,experience_years,message,privacy_version
  ) values (
    item.kind,item.locale,item.full_name,item.email,item.phone,item.city,item.business_name,
    item.discipline,item.experience_years,item.message,item.privacy_version
  );
  return 'accepted';
end $$;
revoke all on function public.reserve_kikiz_altcha(), public.submit_kikiz_altcha(text,bigint,text[],jsonb)
  from public, anon, authenticated, service_role;
grant execute on function public.reserve_kikiz_altcha(), public.submit_kikiz_altcha(text,bigint,text[],jsonb)
  to service_role;
