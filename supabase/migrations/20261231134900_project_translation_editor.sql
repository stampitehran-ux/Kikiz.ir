-- Save a reviewed source revision atomically; RLS and column grants still apply.
create function public.save_kikiz_project_translation(p_project_id uuid,p_locale text,p_expected_source_updated_at timestamptz,p_expected_translation_updated_at timestamptz,p_fields jsonb)
returns public.project_translations language plpgsql security invoker set search_path='' as $$
declare parent_revision timestamptz; copy public.project_translations; saved public.project_translations;
begin
 if not private.is_kikiz_admin() then raise exception 'manager required' using errcode='42501';end if;
 if p_fields is null or jsonb_typeof(p_fields)<>'object' or exists(select 1 from jsonb_object_keys(p_fields) k where k not in ('name','category','intro','challenge','approach','services','outcomes','media_copy','quote_text','quote_attribution','quote_role','seo_title','seo_description','status')) then raise exception 'invalid translation fields' using errcode='22023';end if;
 select updated_at into parent_revision from public.projects where id=p_project_id for share;
 if not found or parent_revision is distinct from p_expected_source_updated_at then raise exception 'source revision changed; reload and review' using errcode='40001';end if;
 copy:=jsonb_populate_record(null::public.project_translations,p_fields);
 if p_expected_translation_updated_at is null then
  insert into public.project_translations(project_id,locale,name,category,intro,challenge,approach,services,outcomes,media_copy,quote_text,quote_attribution,quote_role,seo_title,seo_description,status)
  values(p_project_id,p_locale,copy.name,copy.category,copy.intro,copy.challenge,copy.approach,copy.services,copy.outcomes,copy.media_copy,copy.quote_text,copy.quote_attribution,copy.quote_role,copy.seo_title,copy.seo_description,copy.status) returning * into saved;
 else
  update public.project_translations set name=copy.name,category=copy.category,intro=copy.intro,challenge=copy.challenge,approach=copy.approach,services=copy.services,outcomes=copy.outcomes,media_copy=copy.media_copy,quote_text=copy.quote_text,quote_attribution=copy.quote_attribution,quote_role=copy.quote_role,seo_title=copy.seo_title,seo_description=copy.seo_description,status=copy.status
  where project_id=p_project_id and locale=p_locale and updated_at=p_expected_translation_updated_at returning * into saved;
  if not found then raise exception 'translation revision changed; reload' using errcode='40001';end if;
 end if;
 return saved;
end $$;
revoke all on function public.save_kikiz_project_translation(uuid,text,timestamptz,timestamptz,jsonb) from public,anon,authenticated,service_role;
grant execute on function public.save_kikiz_project_translation(uuid,text,timestamptz,timestamptz,jsonb) to authenticated;
