-- A shared image can be referenced by an editorial record in any locale.
-- Its text alternative belongs to that record, not the underlying bytes.
alter table public.editorial_entries
 add column cover_media_path text,
 add column cover_alt text not null default '',
 add constraint editorial_cover_valid_path check (
  cover_media_path is null or cover_media_path ~* '^[a-z0-9]+(-[a-z0-9]+)*/[a-z0-9_-]+\.(jpg|jpeg|png|webp|avif)$'
 ),
 add constraint editorial_cover_alt_length check (length(cover_alt) <= 300),
 add constraint editorial_cover_public_alt check (
  status <> 'published' or cover_media_path is null or cover_alt ~ '[^[:space:]]'
 );
create index editorial_public_cover_idx on public.editorial_entries(cover_media_path)
 where status='published' and cover_media_path is not null;
create policy "Public downloads published editorial media" on storage.objects
 for select to anon,authenticated using(
  bucket_id='project-media'
  and storage.allow_only_operation('storage.object.get_authenticated')
  and exists(select 1 from public.editorial_entries e where e.status='published'
    and e.cover_media_path=storage.objects.name and e.cover_alt ~ '[^[:space:]]')
 );
