-- Disposable fixtures only.
begin;
do $$
declare actor text;
begin
  foreach actor in array array['anon','authenticated'] loop
    if has_schema_privilege(actor,'kikiz_form_guard','USAGE')
      or has_function_privilege(actor,'public.reserve_kikiz_altcha()','EXECUTE')
      or has_function_privilege(actor,'public.submit_kikiz_altcha(text,bigint,text[],jsonb)','EXECUTE')
      or has_table_privilege(actor,'kikiz_form_guard.used_proofs','SELECT,INSERT,DELETE')
      or has_table_privilege(actor,'kikiz_form_guard.issuance','SELECT,INSERT,UPDATE')
    then raise exception 'public proof access'; end if;
  end loop;
end $$;
set local role service_role;
update kikiz_form_guard.issuance set window_start=now()-interval '1 hour';
insert into kikiz_form_guard.used_proofs values (repeat('f',32),now()-interval '1 minute');
do $$
declare
  key text[] := array[repeat('e',64)];
  deadline bigint := floor(extract(epoch from now()))+90;
  row_data jsonb := '{"kind":"recruitment","locale":"en","full_name":"QA only","email":"altcha@example.test","city":"","discipline":"bar","message":"","privacy_version":"qa","status":"closed"}';
begin
  for i in 1..300 loop
    if not public.reserve_kikiz_altcha() then raise exception 'early issue limit'; end if;
  end loop;
  if public.reserve_kikiz_altcha() then raise exception 'issue limit exceeded'; end if;
  if exists(select 1 from kikiz_form_guard.used_proofs where nonce=repeat('f',32)) then raise exception 'expired nonce retained'; end if;
  if public.submit_kikiz_altcha(repeat('d',32),deadline-120,key,row_data)<>'captcha_invalid'
    or public.submit_kikiz_altcha(repeat('d',32),deadline+200,key,row_data)<>'captcha_invalid'
  then raise exception 'expiry bypass'; end if;
  for i in 1..3 loop
    if public.submit_kikiz_altcha(repeat(i::text,32),deadline,key,row_data)<>'accepted' then raise exception 'valid proof denied'; end if;
    if public.submit_kikiz_altcha(repeat(i::text,32),deadline,key,row_data)<>'captcha_invalid' then raise exception 'replay'; end if;
  end loop;
  if public.submit_kikiz_altcha(repeat('4',32),deadline,key,row_data)<>'rate_limited' then raise exception 'contact cap bypassed'; end if;
  if public.submit_kikiz_altcha(repeat('4',32),deadline,key,row_data)<>'captcha_invalid' then raise exception 'rate-denied proof reused'; end if;
end $$;
reset role;
do $$ begin
  if (select count(*) from public.kikiz_submissions where email='altcha@example.test' and status='new')<>3
  then raise exception 'unexpected submission count/status'; end if;
end $$;
rollback;

-- Independent windows. Test both existing global gates at their boundaries
-- through the same routines called by the handler. Roll back synthetic rows.
begin;
set local role service_role;
do $$
declare
  deadline bigint := floor(extract(epoch from now()))+90;
  row_data jsonb := '{"kind":"recruitment","locale":"en","full_name":"Disposable QA","city":"","discipline":"bar","message":"","privacy_version":"qa-boundary"}';
  outcome text;
begin
  for i in 1..300 loop
    if not public.reserve_kikiz_form_slot('attempt','global') then raise exception 'early attempt denial'; end if;
  end loop;
  if public.reserve_kikiz_form_slot('attempt','global') then raise exception 'attempt cap bypassed'; end if;
  for i in 1..61 loop
    outcome := public.submit_kikiz_altcha(lpad(to_hex(i),32,'0'), deadline,
      array[lpad(to_hex(i),64,'0')], row_data || jsonb_build_object('email','cap-' || i || '@example.test'));
    if outcome is distinct from (case when i<=60 then 'accepted' else 'rate_limited' end)
      then raise exception 'global acceptance quota mismatch'; end if;
  end loop;
end $$;
reset role;
do $$ begin
  if (select count(*) from public.kikiz_submissions where privacy_version='qa-boundary')<>60
    then raise exception 'wrong number of accepted rows'; end if;
end $$;
rollback;
