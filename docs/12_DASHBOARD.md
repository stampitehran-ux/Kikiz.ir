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

The public frontend provides the reusable case-study template and slug routes.\n\n## Project dashboard interface (current frontend stage)\n- `/admin/projects` contains the first Persian RTL project-management interface.\n- The 13 current project records are seeded as empty drafts; editors can add further draft records in the preview UI.\n- Fields cover project name/category, intro, challenge, approach, services, outcomes, hero media URL, gallery URLs, and SEO title/description.\n- The preview supports search, record selection, editing, and local draft persistence in the current browser only.\n- This is a frontend interaction prototype, not a production CMS. It has no authentication, server persistence, shared user access, media upload pipeline, publish/unpublish endpoint, or public-site synchronization.\n- Before production use, replace browser-local persistence with authenticated API + PostgreSQL/Supabase repositories, server-side validation, media storage, roles, revisions, publication workflow, and audit logs. Public project pages must read only published server records.
