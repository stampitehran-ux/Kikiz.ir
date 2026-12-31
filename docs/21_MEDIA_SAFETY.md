# Media safety and project limits

Current hosted project-media bucket is public; owner-authorized development project had zero assets at last read-only inspection. Do not upload confidential media or recruitment files; no claim that unpublished asset bytes are protected today. Project row RLS still hides drafts, but storage URLs are a separate security boundary.

The staged migration enforces maximum three linked images inclusive of cover and the nonempty published introduction. Publication timestamps derive from server transition. Browser validation rejects unsupported/oversize/header-mismatch selections before contacting Storage, and uses extension from validated type. An upload success is not a saved record; persist links by saving the project. Removing a reference is not deleting the storage object.

Next suggested secure increment (not yet implemented or applied):
- Make project and editorial media private, with separate authenticated-admin access and anonymous read authorization only for objects linked to published records.
- Request short-lived signed URLs after database/RLS checks, including administrator-only previews. Keep expiration short to limit exposure after unpublish. Avoid using public object URLs for private content.
- Add a central media asset catalog using stable storage paths, alt text and metadata; don't put recruitment files in project/editorial storage. Do not silently delete unreferenced objects or create paid storage.
- Test role access (anon published only; anon draft denied; non-admin denied writes; admin allowed), actual REST behavior, upload replacement/deletion, and migration rollback. Confirm owner approval before changing hosted bucket visibility or applying migrations.
