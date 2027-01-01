-- Staged only. RLS still filters rows. Both signed-in managers and ordinary
-- users use authenticated, so neither role may select project actor columns.
-- Audit records remain readable only under the existing manager policy.
revoke select on public.projects, public.editorial_entries,
  public.team_members, public.project_translations from public, anon, authenticated;

-- Public archive, detail, alternate, SEO, revision and referenced-media reads.
grant select (id, slug, name, category, status, intro, challenge, approach,
  services, outcomes, hero_media_path, gallery, quote, seo_title,
  seo_description, sort_order, updated_at)
  on public.projects to anon, authenticated;
grant select (id, translation_group, locale, kind, pillar, slug, title, summary,
  body, seo_title, seo_description, status, event_starts_at, published_at,
  cover_media_path, cover_alt, updated_at)
  on public.editorial_entries to anon, authenticated;
grant select (id, slug, locale, name, role_title, bio, portrait_path,
  portrait_alt, sort_order, status)
  on public.team_members to anon, authenticated;
grant select (project_id, locale, name, category, intro, status, source_updated_at,
  seo_title, seo_description, media_copy, challenge, approach, services, outcomes,
  quote_text, quote_attribution, quote_role)
  on public.project_translations to anon, authenticated;

-- Additional lifecycle fields for the authenticated editors and translation
-- RPC return row. RLS is still required. No change to writes or audit grants.
grant select (created_at, published_at) on public.projects to authenticated;
grant select (created_at) on public.editorial_entries to authenticated;
grant select (created_at, updated_at, published_at) on public.team_members to authenticated;
grant select (created_at, updated_at, published_at) on public.project_translations to authenticated;

-- Keep invoker privileges. Read just the five parent fields used below instead
-- of requiring SELECT on the entire row when a manager saves a translation.
create or replace function private.validate_project_translation() returns trigger
 language plpgsql security invoker set search_path='' as $$
declare parent record; entry jsonb; ref_path text; refs text[]; seen text[]:='{}'; item text;
begin
 if tg_op='UPDATE' and (new.project_id<>old.project_id or new.locale<>old.locale) then raise exception 'translation identity is immutable' using errcode='23514';end if;
 select status,updated_at,quote,hero_media_path,gallery into parent from public.projects where id=new.project_id;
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
