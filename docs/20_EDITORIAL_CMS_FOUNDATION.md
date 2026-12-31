# Editorial CMS — first implementation contract

The existing React/Vite frontend and Supabase project are retained. The staged migration adds public.editorial_entries and public.editorial_audit_log. Use existing trusted app_metadata.role=kikiz_admin. Public and admin SELECT policies are separated; drafts and archives never return from an anonymous request. No hosted database changes are part of this commit.

## Content contract
- kind: thinks, article, news, event.
- thinks pillar: perspective, the-why-behind, trend-radar, interactive-insights. Other kinds leave pillar null.
- locale: fa (default), en, ar, zh; unique locale/kind/slug and translation_group/locale.
- Draft may be empty; publish requires title, summary and body, event date for event. Plain text, not HTML. Preserve slug across edits; redirects and localized routes are later work.
- Server maintains created/updated/published timestamps; archive/unpublish clears published_at. Auditing captures actor and before/after for each lifecycle write.
- No fake article or metrics are seeded. Media, interactive structured blocks, revision history UI, and public page routing are not implemented yet.

## Next implementation
Reuse existing session validation for central navigation and admin THINKS editor; do not make a parallel auth store. Add clear loading/error/empty states, explicit publication controls, keyboard/mobile design and regression tests including real data access safeguards. After approval of a safe test target, apply staged migrations and test actual APIs before release. 

## Initial editor
- /admin/thinks uses AdminWorkspace and AdminLogin; /admin aliases /admin/projects. The same browser session supports both modules. Navigation is visible on mobile.
- Search/filter by pillar and status, create a draft, add a linked locale variant without copying untranslated text, edit/explicit publish, unpublish to draft, archive, and confirmed deletion.
- Editor sends only content fields to REST and leaves timestamps to database triggers. Updates/deletes include the last saved updated_at; empty return is a conflict/error, not success.
- Role tests on isolated PostgreSQL passed at CI run 189. New browser coverage uses mocked API responses; hosted migration/real sign-in are still separate release gates.
- Public page readers, rich interactive content, media and News & Events UI are the next milestones.

## Public THINKS journal
- Routes: /thinks (FA default); /thinks/{fa,en,ar,zh} list; /thinks/{locale}/{slug} published detail. All category filters use query parameter pillar; canonical remains locale's index.
- Index selects summaries only; detail and translation queries explicitly constrain kind/locale/slug/group and published status; defensive result filtering complements database RLS. Admin access tokens are not sent for public reads.
- No fake article or image. Plain text reader, local interface copy and dates, RTL/LTR layout, honest error/empty states, client metadata/canonical/noindex. Server-rendered metadata, HTTP status, rich interactive content, images and full site internationalization are separate release items.

## Articles, news and events
The same editor and server-enforced content lifecycle now serves /admin/articles, /admin/news, /admin/events and public /articles, /news, /events (each with locale index and locale/slug detail). Non-THINKS records leave pillar null. Events require valid start time to publish (server constraint and browser validation); store UTC; the editor labels device timezone, and public dates/times are displayed in Asia/Tehran. Upcoming events are grouped first, sorted soonest first; past events follow, most recent first. No hosted migration, event registration or media library was part of this increment.
