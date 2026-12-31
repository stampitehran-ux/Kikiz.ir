-- Staged locale-specific project copy. Parent is the canonical FA/original
-- record, owns slug/order/media paths. No seed or automatic translation.
create table public.project_translations(
 project_id uuid not null references public.projects(id) on delete cascade,
 locale text not null check(locale in ('en','ar','zh')),
 name text not null default '' check(char_length(name)<=160),
 category text not null default '' check(char_length(category)<=160),
 intro text not null default '' check(char_length(intro)<=10000),
 challenge text not null default '' check(char_length(challenge)<=20000),
 approach text not null default '' check(char_length(approach)<=20000),
 services text[] not null default '{}' check(cardinality(services)<=30 and array_position(services,null) is null),
 outcomes text[] not null default '{}' check(cardinality(outcomes)<=30 and array_position(outcomes,null) is null),
 media_copy jsonb not null default '[]'::jsonb check(jsonb_typeof(media_copy)='array'),
 quote_text text not null default '' check(char_length(quote_text)<=2000),
 quote_attribution text not null default '' check(char_length(quote_attribution)<=160),
 quote_role text not null default '' check(char_length(quote_role)<=160),
 seo_title text not null default '' check(char_length(seo_title)<=200),
 seo_description text not null default '' check(char_length(seo_description)<=320),
 status text not null default 'draft' check(status in ('draft','published','archived')),
 source_updated_at timestamptz not null default now(),
 created_at timestamptz not null default now(),updated_at timestamptz not null default now(),published_at timestamptz,
 primary key(project_id,locale),
 constraint project_translation_publish_copy check(status<>'published' or
   (name ~ '[^[:space:]]' and intro ~ '[^[:space:]]' and seo_title ~ '[^[:space:]]'
      and seo_description ~ '[^[:space:]]' and published_at is not null)),
 constraint project_translation_quote_attribution check(quote_text='' or quote_attribution ~ '[^[:space:]]')
);
create index project_translations_public_idx on public.project_translations(locale,project_id) where status='published';
create trigger project_translation_timestamps before insert or update on public.project_translations
 for each row execute function private.set_editorial_timestamps();

-- Localized alt/caption may describe only existing shared media references.
-- No translated path can introduce a fourth asset or access private storage.
create function private.validate_project_translation() returns trigger
 language plpgsql security invoker set search_path='' as $$
declare parent public.projects%rowtype; entry jsonb; ref_path text; refs text[]; seen text[]:='{}'; item text;
begin
 if tg_op='UPDATE' and (new.project_id<>old.project_id or new.locale<>old.locale) then raise exception 'translation identity is immutable' using errcode='23514';end if;
 select * into parent from public.projects where id=new.project_id;
 if not found then raise exception 'project not available' using errcode='23503';end if;
 -- A translation is approved against a specific parent revision. Editing or
 -- unpublishing the parent hides stale translations without deleting them.
 new.source_updated_at:=parent.updated_at;
 if new.status='published' and parent.status<>'published' then raise exception 'publish parent first' using errcode='23514';end if;
 if new.quote_text<>'' and (parent.quote is null or jsonb_typeof(parent.quote)<>'object' or coalesce(parent.quote->>'text','')='') then raise exception 'original quotation required' using errcode='23514';end if;
 foreach item in array new.services loop if char_length(item)>500 then raise exception 'service too long' using errcode='23514';end if;end loop;
 foreach item in array new.outcomes loop if char_length(item)>1000 then raise exception 'outcome too long' using errcode='23514';end if;end loop;
 refs:=array(select distinct x from (
   select parent.hero_media_path as x union all
   select value->>'path' from jsonb_array_elements(parent.gallery)) p where x is not null and x<>'');
 if jsonb_array_length(new.media_copy)>3 then raise exception 'at most three shared image descriptions' using errcode='23514';end if;
 for entry in select value from jsonb_array_elements(new.media_copy) loop
   if jsonb_typeof(entry)<>'object' or not (entry ? 'path') or not (entry ? 'alt')
      or exists(select 1 from jsonb_object_keys(entry) k where k not in ('path','alt','caption'))
      or jsonb_typeof(entry->'path')<>'string' or jsonb_typeof(entry->'alt')<>'string'
      or ((entry ? 'caption') and jsonb_typeof(entry->'caption')<>'string')
      or char_length(entry->>'alt')>300 or coalesce(char_length(entry->>'caption'),0)>500 then
      raise exception 'invalid localized media description' using errcode='23514';
   end if;
   ref_path:=entry->>'path';
   if not(ref_path=any(refs)) or ref_path=any(seen) then raise exception 'localized media must use unique parent reference' using errcode='23514';end if;
   seen:=array_append(seen,ref_path);
   if new.status='published' and not((entry->>'alt') ~ '[^[:space:]]') then raise exception 'localized alt required' using errcode='23514';end if;
 end loop;
 if new.status='published' and cardinality(seen)<>cardinality(refs) then raise exception 'all shared media need localized alt' using errcode='23514';end if;
 return new;
end $$;
revoke all on function private.validate_project_translation() from public,anon,authenticated,service_role;
create trigger project_translation_validate before insert or update on public.project_translations
 for each row execute function private.validate_project_translation();

create table public.project_translation_audit(
 id bigint generated always as identity primary key,
 project_id uuid not null, locale text not null, actor_id uuid references auth.users(id) on delete set null,
 action text not null check(action in ('insert','update','delete')),
 old_record jsonb,new_record jsonb,created_at timestamptz not null default now()
);
create index project_translation_audit_project_idx on public.project_translation_audit(project_id,locale,created_at desc);
create index project_translation_audit_actor_idx on public.project_translation_audit(actor_id);
create function private.audit_project_translation() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_op='INSERT' then insert into public.project_translation_audit(project_id,locale,actor_id,action,new_record) values(new.project_id,new.locale,auth.uid(),'insert',to_jsonb(new));return new;
 elsif tg_op='UPDATE' then insert into public.project_translation_audit(project_id,locale,actor_id,action,old_record,new_record) values(new.project_id,new.locale,auth.uid(),'update',to_jsonb(old),to_jsonb(new));return new;
 else insert into public.project_translation_audit(project_id,locale,actor_id,action,old_record) values(old.project_id,old.locale,auth.uid(),'delete',to_jsonb(old));return old;end if;
end $$;
revoke all on function private.audit_project_translation() from public,anon,authenticated,service_role;
create trigger project_translation_audit_change after insert or update or delete on public.project_translations
 for each row execute function private.audit_project_translation();

alter table public.project_translations enable row level security;
alter table public.project_translation_audit enable row level security;
revoke all on public.project_translations,public.project_translation_audit from public,anon,authenticated,service_role;
grant select on public.project_translations to anon,authenticated;
grant insert(project_id,locale,name,category,intro,challenge,approach,services,outcomes,media_copy,quote_text,quote_attribution,quote_role,seo_title,seo_description,status) on public.project_translations to authenticated;
grant update(name,category,intro,challenge,approach,services,outcomes,media_copy,quote_text,quote_attribution,quote_role,seo_title,seo_description,status) on public.project_translations to authenticated;
grant delete on public.project_translations to authenticated;
grant select on public.project_translation_audit to authenticated;
create policy "Published project translations" on public.project_translations for select to anon,authenticated using(
 status='published' and exists(select 1 from public.projects p where p.id=project_id and p.status='published' and p.updated_at=source_updated_at));
create policy "Managers read project translations" on public.project_translations for select to authenticated using((select private.is_kikiz_admin()));
create policy "Managers insert project translations" on public.project_translations for insert to authenticated with check((select private.is_kikiz_admin()));
create policy "Managers update project translations" on public.project_translations for update to authenticated using((select private.is_kikiz_admin())) with check((select private.is_kikiz_admin()));
create policy "Managers delete project translations" on public.project_translations for delete to authenticated using((select private.is_kikiz_admin()));
create policy "Managers read project translation audit" on public.project_translation_audit for select to authenticated using((select private.is_kikiz_admin()));
