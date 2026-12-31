create extension if not exists pgcrypto;
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create or replace function private.is_kikiz_admin()
returns boolean language sql stable security definer set search_path = ''
as $$ select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'kikiz_admin', false); $$;
revoke all on function private.is_kikiz_admin() from public, anon, authenticated;
grant execute on function private.is_kikiz_admin() to authenticated;

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  name text not null check (length(trim(name)) between 1 and 160),
  category text not null default '',
  intro text not null default '',
  challenge text not null default '',
  approach text not null default '',
  services text[] not null default '{}',
  outcomes text[] not null default '{}',
  hero_media_path text,
  gallery jsonb not null default '[]'::jsonb check (jsonb_typeof(gallery) = 'array'),
  quote jsonb,
  seo_title text not null default '',
  seo_description text not null default '',
  status text not null default 'draft' check (status in ('draft','published','archived')),
  sort_order integer not null default 0,
  created_by uuid references auth.users(id) on delete set null,
  updated_by uuid references auth.users(id) on delete set null,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index projects_public_order_idx on public.projects(status, sort_order, name);
create index projects_updated_at_idx on public.projects(updated_at desc);

create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end;
$$;
create trigger projects_set_updated_at before update on public.projects
for each row execute function public.set_updated_at();

create table public.project_audit_log (
  id bigint generated always as identity primary key,
  project_id uuid,
  actor_id uuid references auth.users(id) on delete set null,
  action text not null check (action in ('insert','update','delete')),
  old_record jsonb,
  new_record jsonb,
  created_at timestamptz not null default now()
);
create index project_audit_project_idx on public.project_audit_log(project_id, created_at desc);

create or replace function public.audit_project_changes()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    insert into public.project_audit_log(project_id, actor_id, action, new_record)
    values (new.id, auth.uid(), 'insert', to_jsonb(new)); return new;
  elsif tg_op = 'UPDATE' then
    insert into public.project_audit_log(project_id, actor_id, action, old_record, new_record)
    values (new.id, auth.uid(), 'update', to_jsonb(old), to_jsonb(new)); return new;
  else
    insert into public.project_audit_log(project_id, actor_id, action, old_record)
    values (old.id, auth.uid(), 'delete', to_jsonb(old)); return old;
  end if;
end;
$$;
revoke all on function public.audit_project_changes() from public, anon, authenticated;
create trigger projects_audit_changes after insert or update or delete on public.projects
for each row execute function public.audit_project_changes();

alter table public.projects enable row level security;
alter table public.project_audit_log enable row level security;
create policy "Public reads published; admins read all" on public.projects
for select to anon, authenticated using (status = 'published' or private.is_kikiz_admin());
create policy "KIKIZ admins insert projects" on public.projects
for insert to authenticated with check (private.is_kikiz_admin());
create policy "KIKIZ admins update projects" on public.projects
for update to authenticated using (private.is_kikiz_admin()) with check (private.is_kikiz_admin());
create policy "KIKIZ admins delete projects" on public.projects
for delete to authenticated using (private.is_kikiz_admin());
create policy "KIKIZ admins read project audit log" on public.project_audit_log
for select to authenticated using (private.is_kikiz_admin());

grant select on public.projects to anon, authenticated;
grant insert, update, delete on public.projects to authenticated;
grant select on public.project_audit_log to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('project-media','project-media',true,10485760,array['image/jpeg','image/png','image/webp','image/avif'])
on conflict (id) do update set public=excluded.public,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;

create policy "Public can view project media" on storage.objects
for select to anon, authenticated using (bucket_id = 'project-media');
create policy "KIKIZ admins upload project media" on storage.objects
for insert to authenticated with check (bucket_id = 'project-media' and private.is_kikiz_admin());
create policy "KIKIZ admins update project media" on storage.objects
for update to authenticated using (bucket_id = 'project-media' and private.is_kikiz_admin())
with check (bucket_id = 'project-media' and private.is_kikiz_admin());
create policy "KIKIZ admins delete project media" on storage.objects
for delete to authenticated using (bucket_id = 'project-media' and private.is_kikiz_admin());
