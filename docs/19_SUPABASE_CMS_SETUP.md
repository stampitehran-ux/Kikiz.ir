# Supabase CMS setup

Project: `kikiz-studio`
Project ref: `dzjsohctkwqswbqcjdth`
Region: `eu-central-1` (Frankfurt)
API URL: `https://dzjsohctkwqswbqcjdth.supabase.co`

## Runtime configuration
Set these Vite variables in local `.env` (copy `.env.example`) and deployment build environment:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`

Only the publishable key is allowed in browser code. Never expose a `service_role` or secret key.

## Data model
- `public.projects`: reusable case-study records, publication state, content, SEO and media paths.
- `public.project_audit_log`: append-only trigger audit of project changes.
- Storage bucket `project-media`: private on the authorized development environment; published-reference direct downloads via RLS, authenticated KIKIZ-admin read/write; image MIME allowlist and 10 MiB cap. Real stored-file verification remains pending.
- RLS ensures anonymous visitors can read published projects only.
- Admin role is read from the signed JWT `app_metadata.role = kikiz_admin`; users cannot grant this role to themselves from the browser.

## First administrator bootstrap (manual security step)
1. In Supabase Dashboard > Authentication > Users, create/invite the intended KIKIZ administrator using a verified work email.
2. Set that user's **app_metadata** to `{"role":"kikiz_admin"}` using the trusted Supabase admin interface. Do not put this role in user-editable `user_metadata`.
3. Disable public sign-ups in Authentication settings after the initial admin account is ready.
4. Sign in at `/admin/projects`. The app intentionally has no public sign-up form.

The connected Supabase toolset does not expose Auth Admin user invitation or app_metadata mutation, so this bootstrap cannot safely be automated from this workspace. No user or password has been created here.

## Project editing
- Drafts are visible only to KIKIZ administrators.
- Public detail routes query only `status=published`.
- Publishing requires a non-empty introduction and an explicit editor action.
- Uploads go to `project-media/<slug>/<uuid>.<extension>`; supported formats: JPEG, PNG, WebP, AVIF.
- The browser client uses the publishable key and the signed-in user's access token; RLS is the enforcement boundary.

## Local development
Copy `.env.example` to `.env`. Do not commit `.env`.

## 2026-12-31 live development checkpoint
Owner confirmed this project is non-production and authorized the two foundation migrations and assignment of trusted manager role to the confirmed existing owner account. Both migrations applied; server history versions 20261231103730 and 20261231103743 are reflected in Git. Real anonymous public REST returns 200 with no published content; audit endpoint denied. Exactly one trusted admin role verified. No password was created or changed. Owner must sign in anew; real authenticated CRUD is still unverified. Public Auth signup/settings and leaked-password protection need separate security review; no settings changed.

Latest checkpoint: three media migrations applied and owner-only preview version 2 built from CI-green shared-library commit. Real `/auth/v1/settings` returned `disable_signup=false`; signup is absent from UI but backend signup must be disabled. Leaked-password protection is available on Pro or higher per official docs, so do not incur cost without owner approval. See docs/22_AUTH_QA.md.
