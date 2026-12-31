-- Enforce the approved maximum of three images per project, including the cover.
-- No data is deleted or modified by this migration.
alter table public.projects
  add constraint projects_three_images_max check (
    case when jsonb_typeof(gallery) = 'array'
      then jsonb_array_length(gallery) +
        case when nullif(btrim(hero_media_path), '') is null then 0 else 1 end <= 3
      else false end
  ),
  add constraint projects_publish_requires_intro check (
    status <> 'published' or (intro ~ '[^[:space:]]' and published_at is not null)
  );

-- Publication timestamps are managed by the database rather than browser clocks.
create or replace function private.set_project_publication()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.status <> 'published' then
    new.published_at := null;
  elsif tg_op = 'INSERT' then
    new.published_at := now();
  elsif old.status <> 'published' then
    new.published_at := now();
  else
    new.published_at := coalesce(old.published_at, now());
  end if;
  return new;
end; $$;
revoke all on function private.set_project_publication() from public, anon, authenticated;
create trigger projects_set_publication before insert or update on public.projects
  for each row execute function private.set_project_publication();
