begin;

create table public.website_settings (
 locale text not null check (locale in ('fa','en','ar','zh')),
 status text not null default 'draft' check (status in ('draft','published')),
 brand_name text not null check (char_length(brand_name) <= 160 and brand_name ~ '[^[:space:]]'),
 brand_copy text not null default '' check (char_length(brand_copy) <= 3000),
 seo_title text not null default '' check (char_length(seo_title) <= 160),
 seo_description text not null default '' check (char_length(seo_description) <= 320),
 updated_at timestamptz not null default clock_timestamp(),
 primary key (locale,status)
);

create table public.website_contacts (
 locale text not null check (locale in ('fa','en','ar','zh')),
 owner_key text not null check (owner_key in ('brand','ardalan','erfan')),
 contact_key text not null check (char_length(contact_key) <= 64 and contact_key ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
 status text not null default 'draft' check (status in ('draft','published')),
 label text not null check (char_length(label) <= 120 and label ~ '[^[:space:]]'),
 channel text not null check (channel in ('email','phone','social')),
 destination text not null check (char_length(destination) <= 512),
 updated_at timestamptz not null default clock_timestamp(),
 primary key (locale,owner_key,contact_key,status),
 check (
    (channel='phone' and destination ~ '^\+[1-9][0-9]{7,14}$')
 or (channel='email' and destination ~ '^[A-Za-z0-9._+%-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$')
 or (channel='social' and destination ~ '^https://[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+(/[A-Za-z0-9._~/%+-]*)?$')
 )
);

create table public.website_settings_audit (
 id bigint generated always as identity primary key,
 actor_id uuid,
 operation text not null check (operation in ('INSERT','UPDATE','DELETE')),
 resource text not null check (resource in ('website_settings','website_contacts')),
 row_key jsonb not null,
 occurred_at timestamptz not null default clock_timestamp()
);

create function private.audit_website_settings() returns trigger
 language plpgsql security definer set search_path='' as $$
declare
 record_data jsonb := case when tg_op='DELETE' then to_jsonb(old) else to_jsonb(new) end;
begin
 insert into public.website_settings_audit(actor_id,operation,resource,row_key)
 values (auth.uid(),tg_op,tg_table_name,jsonb_strip_nulls(jsonb_build_object(
  'locale',record_data->'locale','status',record_data->'status',
  'owner_key',record_data->'owner_key','contact_key',record_data->'contact_key'
 )));
 return null;
end
$$;
revoke all on function private.audit_website_settings() from public,anon,authenticated,service_role;

-- now() is constant within a transaction. A publication consumes the source
-- revision, even if the published row is withdrawn before an old tab retries.
create function private.touch_website_revision() returns trigger
 language plpgsql security invoker set search_path='' as $$
begin
 new.updated_at := greatest(clock_timestamp(),old.updated_at + interval '1 microsecond');
 return new;
end
$$;
revoke all on function private.touch_website_revision() from public,anon,authenticated,service_role;

create trigger website_settings_touch before update on public.website_settings
 for each row execute function private.touch_website_revision();
create trigger website_contacts_touch before update on public.website_contacts
 for each row execute function private.touch_website_revision();
create trigger website_settings_audit after insert or update or delete on public.website_settings
 for each row execute function private.audit_website_settings();
create trigger website_contacts_audit after insert or update or delete on public.website_contacts
 for each row execute function private.audit_website_settings();

alter table public.website_settings enable row level security;
alter table public.website_contacts enable row level security;
alter table public.website_settings_audit enable row level security;

revoke all on public.website_settings,public.website_contacts,public.website_settings_audit
 from public,anon,authenticated,service_role;

grant select(locale,status,brand_name,brand_copy,seo_title,seo_description)
 on public.website_settings to anon,authenticated;
grant select(locale,owner_key,contact_key,status,label,channel,destination)
 on public.website_contacts to anon,authenticated;
grant select(updated_at) on public.website_settings,public.website_contacts to authenticated;
grant insert(locale,status,brand_name,brand_copy,seo_title,seo_description),
 update(brand_name,brand_copy,seo_title,seo_description), delete on public.website_settings to authenticated;
grant insert(locale,owner_key,contact_key,status,label,channel,destination),
 update(label,channel,destination), delete on public.website_contacts to authenticated;
grant select on public.website_settings_audit to authenticated;

create policy website_settings_public on public.website_settings
 for select to anon,authenticated using(status='published');
create policy website_contacts_public on public.website_contacts
 for select to anon,authenticated using(status='published');
create policy website_settings_manager on public.website_settings
 for all to authenticated using((select private.is_kikiz_admin())) with check(status='draft' and (select private.is_kikiz_admin()));
create policy website_contacts_manager on public.website_contacts
 for all to authenticated using((select private.is_kikiz_admin())) with check(status='draft' and (select private.is_kikiz_admin()));
create policy website_settings_audit_manager on public.website_settings_audit
 for select to authenticated using((select private.is_kikiz_admin()));

-- Only this operation can write published content. The browser supplies keys
-- and expected revisions, never the text to publish. Updating the draft locks
-- it and consumes its revision. Any target conflict rolls back both changes.
create function private.publish_website_version(
 p_locale text,p_owner_key text,p_contact_key text,
 p_draft_revision timestamptz,p_published_revision timestamptz
) returns jsonb language plpgsql security definer set search_path='' as $$
declare
 s public.website_settings%rowtype;
 c public.website_contacts%rowtype;
 new_draft_revision timestamptz;
 result jsonb;
begin
 if not private.is_kikiz_admin() or auth.uid() is null then
  raise insufficient_privilege;
 end if;
 if p_owner_key is null and p_contact_key is null then
  update public.website_settings set brand_name=brand_name
   where locale=p_locale and status='draft' and updated_at=p_draft_revision returning * into s;
  if not found then raise sqlstate 'PT409' using message='Stale website draft'; end if;
  new_draft_revision := s.updated_at;
  if p_published_revision is null then
   insert into public.website_settings(locale,status,brand_name,brand_copy,seo_title,seo_description)
    values(p_locale,'published',s.brand_name,s.brand_copy,s.seo_title,s.seo_description)
    on conflict do nothing returning * into s;
  else
   update public.website_settings set brand_name=s.brand_name,brand_copy=s.brand_copy,
    seo_title=s.seo_title,seo_description=s.seo_description
    where locale=p_locale and status='published' and updated_at=p_published_revision returning * into s;
  end if;
  if not found then raise sqlstate 'PT409' using message='Stale website publication'; end if;
  result := to_jsonb(s);
 else
  update public.website_contacts set label=label
   where locale=p_locale and owner_key=p_owner_key and contact_key=p_contact_key
    and status='draft' and updated_at=p_draft_revision returning * into c;
  if not found then raise sqlstate 'PT409' using message='Stale contact draft'; end if;
  new_draft_revision := c.updated_at;
  if p_published_revision is null then
   insert into public.website_contacts(locale,owner_key,contact_key,status,label,channel,destination)
    values(p_locale,p_owner_key,p_contact_key,'published',c.label,c.channel,c.destination)
    on conflict do nothing returning * into c;
  else
   update public.website_contacts set label=c.label,channel=c.channel,destination=c.destination
    where locale=p_locale and owner_key=p_owner_key and contact_key=p_contact_key
     and status='published' and updated_at=p_published_revision returning * into c;
  end if;
  if not found then raise sqlstate 'PT409' using message='Stale contact publication'; end if;
  result := to_jsonb(c);
 end if;
 return jsonb_build_object('publication',result,'draft_revision',new_draft_revision);
end
$$;
revoke all on function private.publish_website_version(text,text,text,timestamptz,timestamptz)
 from public,anon,authenticated,service_role;
grant execute on function private.publish_website_version(text,text,text,timestamptz,timestamptz) to authenticated;

create function public.publish_website_version(
 p_locale text,p_owner_key text,p_contact_key text,
 p_draft_revision timestamptz,p_published_revision timestamptz
) returns jsonb language sql security invoker set search_path='' as $$
 select private.publish_website_version($1,$2,$3,$4,$5)
$$;
revoke all on function public.publish_website_version(text,text,text,timestamptz,timestamptz)
 from public,anon,authenticated,service_role;
grant execute on function public.publish_website_version(text,text,text,timestamptz,timestamptz) to authenticated;
commit;
