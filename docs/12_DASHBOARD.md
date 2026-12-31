# Dashboard

Dashboard modules: Overview, Hero/Page Builder, Services, Projects, Media Library, Blog/Articles, SEO Manager, Leads, Locations, FAQ, Redirects, Users/Roles, Settings, Audit Log.

Editors must be able to change every public content field without code deployment.

## Projects module
- Create, edit, duplicate, preview, publish, unpublish, archive, reorder, and delete project records.
- Use the shared public case-study template; do not create a separate layout per project.
- Manage all project fields, localized content, gallery/media ordering, alt text, SEO, related projects, and publication status.
- Save drafts without exposing them publicly; publish only after an explicit editor action.
- Validate required fields and media permissions before publishing.
- Preserve slug history and create redirects when a published slug changes.
- Keep an audit trail of edits and publication actions.

The public frontend provides the reusable case-study template and slug routes.

## Project dashboard interface (current frontend stage)
- `/admin/projects` contains the first Persian RTL project-management interface.
- The 13 current project records are seeded as empty drafts; editors can add further draft records in the preview UI.
- Fields cover project name/category, intro, challenge, approach, services, outcomes, hero media URL, gallery URLs, and SEO title/description.
- `/admin/projects` now uses Supabase email/password authentication and requires the trusted JWT `app_metadata.role = kikiz_admin` claim.
- Project drafts and publication state persist in `public.projects`; public case-study routes read only published records.
- Project media uploads to the `project-media` Storage bucket with MIME and 10 MiB limits.
- RLS protects project records and media writes; project edits are captured in `public.project_audit_log`.
- Browser code uses only the Supabase publishable key. Never expose a service-role key.
- First-admin creation and role assignment remain a manual trusted Supabase Dashboard bootstrap because the connected toolset does not expose Auth Admin invitations or app_metadata mutation. Disable public sign-ups after creating the first admin.
- Configure `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` from `.env.example` in local/deployment environments.
- Supabase project setup and admin bootstrap instructions: `docs/19_SUPABASE_CMS_SETUP.md`.
