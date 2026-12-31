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
