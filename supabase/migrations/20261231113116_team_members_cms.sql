-- Public professional profiles only; never store employment/submission data here.
create table public.team_members (
 id uuid primary key default gen_random_uuid(),
 slug text not null check(slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug)<=120),
 locale text not null default 'fa' check(locale in ('fa','en','ar','zh')),
 name text not null default '' check(length(name)<=160),
 role_title text not null default '' check(length(role_title)<=160),
 bio text not null default '' check(length(bio)<=3000),
 portrait_path text check(portrait_path is null or portrait_path ~* '^[a-z0-9]+(-[a-z0-9]+)*/[a-z0-9_-]+\.(jpg|jpeg|png|webp|avif)$'),
 portrait_alt text not null default '' check(length(portrait_alt)<=300),
 sort_order integer not null default 0,
 status text not null default 'draft' check(status in ('draft','published','archived')),
 created_at timestamptz not null default now(),updated_at timestamptz not null default now(),published_at timestamptz,
 unique(locale,slug),
 constraint team_publish_requires_identity check(status<>'published' or
   (name ~ '[^[:space:]]' and role_title ~ '[^[:space:]]' and published_at is not null
     and (portrait_path is null or portrait_alt ~ '[^[:space:]]')))
);
create index team_public_order_idx on public.team_members(locale,sort_order,name,slug) where status='published';
create index team_public_portrait_idx on public.team_members(portrait_path) where status='published' and portrait_path is not null;
create trigger team_set_timestamps before insert or update on public.team_members
 for each row execute function private.set_editorial_timestamps();

create table public.team_audit_log (
 id bigint generated always as identity primary key,
 member_id uuid not null,actor_id uuid references auth.users(id) on delete set null,
 action text not null check(action in ('insert','update','delete')),
 old_record jsonb,new_record jsonb,created_at timestamptz not null default now()
);
create index team_audit_member_idx on public.team_audit_log(member_id,created_at desc);
create function private.audit_team_changes() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if tg_op='INSERT' then
 insert into public.team_audit_log(member_id,actor_id,action,new_record) values(new.id,auth.uid(),'insert',to_jsonb(new)); return new;
 elsif tg_op='UPDATE' then
 insert into public.team_audit_log(member_id,actor_id,action,old_record,new_record) values(new.id,auth.uid(),'update',to_jsonb(old),to_jsonb(new)); return new;
 else
 insert into public.team_audit_log(member_id,actor_id,action,old_record) values(old.id,auth.uid(),'delete',to_jsonb(old)); return old;
 end if;
end $$;
revoke all on function private.audit_team_changes() from public,anon,authenticated;
create trigger team_audit_changes after insert or update or delete on public.team_members for each row execute function private.audit_team_changes();

alter table public.team_members enable row level security;
alter table public.team_audit_log enable row level security;
revoke all on public.team_members,public.team_audit_log from public,anon,authenticated;
grant select on public.team_members to anon,authenticated;
grant insert,update,delete on public.team_members to authenticated;
grant select on public.team_audit_log to authenticated;
create policy "Public reads published team" on public.team_members for select to anon,authenticated using(status='published');
create policy "KIKIZ admins read all team" on public.team_members for select to authenticated using((select private.is_kikiz_admin()));
create policy "KIKIZ admins insert team" on public.team_members for insert to authenticated with check((select private.is_kikiz_admin()));
create policy "KIKIZ admins update team" on public.team_members for update to authenticated using((select private.is_kikiz_admin())) with check((select private.is_kikiz_admin()));
create policy "KIKIZ admins delete team" on public.team_members for delete to authenticated using((select private.is_kikiz_admin()));
create policy "KIKIZ admins read team audit" on public.team_audit_log for select to authenticated using((select private.is_kikiz_admin()));
create policy "Public downloads published team portraits" on storage.objects for select to anon,authenticated using(
 bucket_id='project-media' and storage.allow_only_operation('storage.object.get_authenticated')
 and exists(select 1 from public.team_members t where t.status='published' and t.portrait_path=storage.objects.name and t.portrait_alt ~ '[^[:space:]]')
);
-- No seed content. Existing founder facts remain as historical review artwork, not CMS records.
