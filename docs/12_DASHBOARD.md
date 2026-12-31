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

The current frontend phase provides the reusable public template and slug routes. Dashboard CRUD, authentication, database persistence, uploads, and role permissions are not implemented yet.
