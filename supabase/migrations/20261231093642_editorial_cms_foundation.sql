-- A single editorial content model for KIKIZ THINKS, articles and news/events.
-- No sample articles or client facts are seeded. This is a staged migration.
create table public.editorial_entries (
  id uuid primary key default gen_random_uuid(),
  translation_group uuid not null default gen_random_uuid(),
  locale text not null default 'fa' check (locale in ('fa','en','ar','zh')),
  kind text not null check (kind in ('thinks','article','news','event')),
  pillar text,
  slug text not null check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$' and char_length(slug) <= 120),
  title text not null default '' check (char_length(title) <= 200),
  summary text not null default '' check (char_length(summary) <= 600),
  body text not null default '' check (char_length(body) <= 100000),
  seo_title text not null default '' check (char_length(seo_title) <= 200),
  seo_description text not null default '' check (char_length(seo_description) <= 320),
  status text not null default 'draft' check (status in ('draft','published','archived')),
  event_starts_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  published_at timestamptz,
  unique (locale, kind, slug),
  unique (translation_group, locale),
  constraint editorial_pillar_matches_kind check (
    (kind = 'thinks' and pillar is not null and pillar in
      ('perspective','the-why-behind','trend-radar','interactive-insights'))
    or (kind <> 'thinks' and pillar is null)
  ),
  constraint editorial_publish_requires_content check (
    status <> 'published' or
    (length(trim(title)) > 0 and length(trim(summary)) > 0 and length(trim(body)) > 0
     and published_at is not null
     and (kind <> 'event' or event_starts_at is not null))
  )
);

create index editorial_public_idx on public.editorial_entries(locale, kind, published_at desc)
  where status = 'published';
create index editorial_admin_updated_idx on public.editorial_entries(updated_at desc);

create or replace function private.set_editorial_timestamps()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  if tg_op = 'INSERT' then
    new.created_at := now();
    new.published_at := case when new.status = 'published' then now() else null end;
  else
    new.created_at := old.created_at;
    if new.status <> 'published' then
      new.published_at := null;
    elsif old.status <> 'published' then
      new.published_at := now();
    else
      new.published_at := old.published_at;
    end if;
  end if;
  return new;
end; $$;
revoke all on function private.set_editorial_timestamps() from public, anon, authenticated;
create trigger editorial_set_timestamps before insert or update on public.editorial_entries
  for each row execute function private.set_editorial_timestamps();

create table public.editorial_audit_log (
  id bigint generated always as identity primary key,
  entry_id uuid not null,
  actor_id uuid references auth.users(id) on delete set null,
  action text not null check (action in ('insert','update','delete')),
  old_record jsonb,
  new_record jsonb,
  created_at timestamptz not null default now()
);
create index editorial_audit_entry_idx on public.editorial_audit_log(entry_id, created_at desc);

create or replace function private.audit_editorial_changes()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    insert into public.editorial_audit_log(entry_id,actor_id,action,new_record)
      values(new.id,auth.uid(),'insert',to_jsonb(new));
    return new;
  elsif tg_op = 'UPDATE' then
    insert into public.editorial_audit_log(entry_id,actor_id,action,old_record,new_record)
      values(new.id,auth.uid(),'update',to_jsonb(old),to_jsonb(new));
    return new;
  else
    insert into public.editorial_audit_log(entry_id,actor_id,action,old_record)
      values(old.id,auth.uid(),'delete',to_jsonb(old));
    return old;
  end if;
end; $$;
revoke all on function private.audit_editorial_changes() from public, anon, authenticated;
create trigger editorial_audit_changes after insert or update or delete on public.editorial_entries
  for each row execute function private.audit_editorial_changes();

alter table public.editorial_entries enable row level security;
alter table public.editorial_audit_log enable row level security;
-- Explicit grants and separate policies keep anon outside the admin-only helper.
revoke all on public.editorial_entries, public.editorial_audit_log from public, anon, authenticated;
grant select on public.editorial_entries to anon, authenticated;
grant insert, update, delete on public.editorial_entries to authenticated;
grant select on public.editorial_audit_log to authenticated;

create policy "Public reads published editorial"
 on public.editorial_entries for select to anon, authenticated using (status = 'published');
create policy "KIKIZ admins read all editorial"
 on public.editorial_entries for select to authenticated using ((select private.is_kikiz_admin()));
create policy "KIKIZ admins insert editorial"
 on public.editorial_entries for insert to authenticated with check ((select private.is_kikiz_admin()));
create policy "KIKIZ admins update editorial"
 on public.editorial_entries for update to authenticated
 using ((select private.is_kikiz_admin())) with check ((select private.is_kikiz_admin()));
create policy "KIKIZ admins delete editorial"
 on public.editorial_entries for delete to authenticated using ((select private.is_kikiz_admin()));
create policy "KIKIZ admins read editorial audit"
 on public.editorial_audit_log for select to authenticated using ((select private.is_kikiz_admin()));
