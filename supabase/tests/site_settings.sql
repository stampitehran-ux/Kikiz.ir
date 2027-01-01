begin;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-000000000251","app_metadata":{"role":"kikiz_admin"}}',true);
insert into public.website_settings(locale,brand_name) values ('fa','Synthetic draft');
update public.website_settings set brand_name='Synthetic public' where locale='fa';
select public.publish_website_version('fa',null,null,updated_at,null) is not null
 from public.website_settings where locale='fa' and status='draft';
insert into public.website_contacts(locale,owner_key,contact_key,label,channel,destination)
 values ('fa','ardalan','email','Synthetic draft','email','qa@example.invalid');
insert into public.website_contacts(locale,owner_key,contact_key,label,channel,destination)
 values ('fa','erfan','social','Synthetic public','social','https://example.invalid/test');
select public.publish_website_version('fa','erfan','social',updated_at,null) is not null
 from public.website_contacts where owner_key='erfan' and status='draft';
update public.website_settings set brand_name='Synthetic revised draft' where locale='fa' and status='draft';
do $$
begin
 if (select count(locale) from public.website_settings)<>2
    or not exists (select brand_name from public.website_settings where brand_name='Synthetic public')
    or (select count(owner_key) from public.website_contacts)<>3 then
   raise exception 'Manager cannot see both states or edited publication by mistake';
 end if;
 if (select count(id) from public.website_settings_audit where actor_id='00000000-0000-4000-8000-000000000251')<>9 then
   raise exception 'Expected nine attributed audit operations';
 end if;
 begin
  insert into public.website_settings(locale,status,brand_name) values ('ar','published','Direct write');
  raise exception 'Direct publish allowed';
 exception when insufficient_privilege then null;
 end;
 begin
  update public.website_contacts set label='Direct write' where status='published';
  if found then raise exception 'Direct publication update allowed'; end if;
 exception when insufficient_privilege then null;
 end;
 if exists (select 1 from public.website_settings_audit where row_key::text like '%Synthetic%') then
   raise exception 'Audit stores content';
 end if;
 begin
  insert into public.website_contacts(locale,owner_key,contact_key,label,channel,destination)
   values ('fa','brand','unsafe','Test','social','javascript:alert(1)');
  raise exception 'Unsafe destination accepted';
 exception when check_violation then null;
 end;
end
$$;
delete from public.website_contacts where owner_key='ardalan';
do $$
begin
 if not exists (select 1 from public.website_settings_audit where operation='DELETE' and resource='website_contacts') then
  raise exception 'Delete not audited';
 end if;
end
$$;
insert into public.website_contacts(locale,owner_key,contact_key,label,channel,destination)
 values ('fa','ardalan','email','Synthetic draft','email','qa@example.invalid');

do $$
declare
 d timestamptz;
 p timestamptz;
begin
 select updated_at into strict d from public.website_settings where status='draft';
 select updated_at into strict p from public.website_settings where status='published';
 begin
  perform public.publish_website_version('fa',null,null,d,null);
  raise exception 'Missing target revision overwrote publication';
 exception when sqlstate 'PT409' then null;
 end;
 begin
  perform public.publish_website_version('fa',null,null,d,p-interval '1 second');
  raise exception 'Stale target accepted';
 exception when sqlstate 'PT409' then null;
 end;
 perform public.publish_website_version('fa',null,null,d,p);
 delete from public.website_settings where status='published' and updated_at=p;
 if found then raise exception 'Stale withdrawal succeeded'; end if;
 delete from public.website_settings where status='draft' and updated_at=d;
 if found then raise exception 'Stale delete succeeded'; end if;
 if not exists(select from public.website_settings where status='published' and brand_name='Synthetic revised draft') then
  raise exception 'Current publication missing';
 end if;
 select updated_at into strict d from public.website_contacts where owner_key='erfan' and status='draft';
 select updated_at into strict p from public.website_contacts where status='published';
 update public.website_contacts set label='Newer' where owner_key='erfan' and status='draft';
 begin
  perform public.publish_website_version('fa','erfan','social',d,p);
  raise exception 'Stale contact accepted';
 exception when sqlstate 'PT409' then null;
 end;
 select updated_at into strict d from public.website_contacts where owner_key='erfan' and status='draft';
 perform public.publish_website_version('fa','erfan','social',d,p);
 delete from public.website_contacts where owner_key='erfan' and status='published';
 begin
  perform public.publish_website_version('fa','erfan','social',d,null);
  raise exception 'Stale tab resurrected withdrawn contact';
 exception when sqlstate 'PT409' then null;
 end;
 select updated_at into strict d from public.website_contacts where owner_key='erfan' and status='draft';
 perform public.publish_website_version('fa','erfan','social',d,null);
 delete from public.website_contacts where owner_key='erfan' and status='draft';
 begin
  perform public.publish_website_version('fa','erfan','social',d,null);
  raise exception 'Deleted draft accepted';
 exception when sqlstate 'PT409' then null;
 end;
end
$$;
select set_config('request.jwt.claims','{"user_metadata":{"role":"kikiz_admin"}}',true);
do $$
begin
 if (select count(locale) from public.website_settings)<>1 or
    (select count(owner_key) from public.website_contacts)<>1 or
    (select count(id) from public.website_settings_audit)<>0 then
  raise exception 'Ordinary authenticated role exposed private records';
 end if;
 begin
  perform public.publish_website_version('fa',null,null,now(),null);
  raise exception 'Role spoof published';
 exception when insufficient_privilege then null;
 end;
 update public.website_settings set brand_name='Unauthorized';
 if found then raise exception 'Ordinary role edits settings'; end if;
 delete from public.website_contacts;
 if found then raise exception 'Ordinary role deletes contact'; end if;
 begin
  insert into public.website_settings(locale,brand_name) values ('en','Unauthorized');
  raise exception 'Ordinary role inserts settings';
 exception when insufficient_privilege then null;
 end;
end
$$;

reset role;
set local role anon;
do $$
begin
 if (select count(locale) from public.website_settings where status='published')<>1
    or exists (select locale from public.website_settings where status='draft')
    or (select count(owner_key) from public.website_contacts where owner_key='erfan')<>1
    or exists (select owner_key from public.website_contacts where owner_key='ardalan') then
   raise exception 'Public result did not isolate drafts';
 end if;
 begin
  perform public.publish_website_version('fa',null,null,now(),null);
  raise exception 'Anonymous execution';
 exception when insufficient_privilege then null;
 end;
 begin
  perform updated_at from public.website_contacts;
  raise exception 'Anonymous contact metadata read';
 exception when insufficient_privilege then null;
 end;
 begin
  perform updated_at from public.website_settings;
  raise exception 'Anonymous metadata read';
 exception when insufficient_privilege then null;
 end;
 begin
  perform actor_id from public.website_settings_audit;
  raise exception 'Anonymous audit read';
 exception when insufficient_privilege then null;
 end;
end
$$;
rollback;
