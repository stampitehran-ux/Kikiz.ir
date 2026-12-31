# Media safety and project limits

At the initial audit the hosted project-media bucket was public; after the owner-authorized migration it is private (verified), with zero stored assets. Actual file-level read/write verification is still pending. Do not upload confidential media or recruitment files; no claim that unpublished asset bytes are protected today. Project row RLS still hides drafts, but storage URLs are a separate security boundary.

The staged migration enforces maximum three linked images inclusive of cover and the nonempty published introduction. Publication timestamps derive from server transition. Browser validation rejects unsupported/oversize/header-mismatch selections before contacting Storage, and uses extension from validated type. An upload success is not a saved record; persist links by saving the project. Removing a reference is not deleting the storage object.

Next suggested secure increment (not yet implemented or applied):
- Make project and editorial media private, with separate authenticated-admin access and anonymous read authorization only for objects linked to published records.
- Request short-lived signed URLs after database/RLS checks, including administrator-only previews. Keep expiration short to limit exposure after unpublish. Avoid using public object URLs for private content.
- Add a central media asset catalog using stable storage paths, alt text and metadata; don't put recruitment files in project/editorial storage. Do not silently delete unreferenced objects or create paid storage.
- Test role access (anon published only; anon draft denied; non-admin denied writes; admin allowed), actual REST behavior, upload replacement/deletion, and migration rollback. Confirm owner approval before changing hosted bucket visibility or applying migrations.

## Private project download increment (staged)
The new migration restricts public access by project publication reference AND Supabase Storage's `storage.allow_only_operation('storage.object.get_authenticated')`; authenticated administrator has its own read policy. Public signing/listing are denied. Existing path format is retained. Frontend fetches bytes only via protected endpoint with anonymous publishable key or separately selected admin token; never uses public URLs or shares signed URLs. This intentionally supersedes the earlier signed-URL proposal because a public signing policy would permit callers to choose their own expiry.

References: [Storage permissions](https://supabase.com/docs/guides/storage/security/permissions), [download serving](https://supabase.com/docs/guides/storage/serving/downloads), [cache behavior](https://supabase.com/docs/guides/storage/cdn/smart-cdn). Browser requests use no-store; uploads request 60-second cache control. Already delivered bytes and provider-side caching may remain accessible after a publication is withdrawn. Do not promise retroactive revocation.

Before hosted transition: approve both staged migrations, verify no preexisting incompatible records/objects, coordinate the owner-only QA snapshot with protected endpoint and verify actual anonymous/manager traffic (no confidential assets). If the new UI breaks, keep bucket private while restoring compatible frontend; reverting public visibility would expose drafts and must never be automatic. No storage metadata/bytes are removed.

## Library and editorial cover workflow
Central page /admin/media browses one-level buckets (existing project slug folders and shared library folder), up to 24 items per request. Search and preview are explicit. Existing file metadata comes directly from Storage; uploads are validated and create unique stable paths. Reuse an existing file in project cover/gallery or in any editorial cover; each published editorial cover requires a localized alt description. Unlinking never deletes the physical file. Shared published references grant read access until all published references are removed. A general asset-deletion workflow needs a reference check/confirmation in a future increment. Do not upload applicant data or confidential files.
