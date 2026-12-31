# Roadmap
1. Revalidate branch, existing docs, schema and admin bootstrap; central CMS navigation and shared authorization.
2. Editorial CMS: KIKIZ THINKS (Perspective, The Why Behind, Trend Radar, Interactive Insights), articles, News & Events; draft/publish/archive/delete, media, SEO, public published-only pages.
3. Team management and Talent Network; recruitment and project inquiry forms; secure status tracking New / Under Review / Contacted / Closed.
4. CAPTCHA, server validation, rate limiting, privacy, RLS and storage security; evaluate accessibility and Iran connectivity.
5. Analytics: traffic, behavior, SEO, content, leads/conversion; AI insights with supporting metrics and hypotheses, not causal certainty. No paid services without approval.
6. Technical SEO, metadata, canonical URLs, sitemap, robots, structured data based on verified facts; Persian/EN/AR/ZH and Light/Dark/System completion.
7. Performance, accessibility, mobile/desktop and security QA; owner acceptance, deployment only after explicit approval.
Each milestone: inspect, implement, test, commit, verify CI, document blockers. Scope/order is proposed implementation sequencing, not evidence of completion.

## Current delivery checkpoint (2026-12-31)
- Phase 1 audit complete; public project-access regression fixed in a staged migration (not applied to hosted Supabase). Role tests added.
- Phase 2 started: editorial schema and RLS/audit contract staged; next increment is central admin navigation + THINKS editor and public reader, followed by media and news/event workflows.
- Production remains untouched. CI and live integration are distinct gates; green browser mocks are not proof of actual publish behaviour.
- Central admin shell and THINKS editor implemented on the review branch; public editorial routes, media and live safe integration remain open. See PROJECT_HANDOVER.md for actual validation evidence.
- THINKS public index/reader and localized publication selection implemented; staged database migration and real live integration remain unverified. Next: shared editorial modules for articles, News & Events and media, then remaining CMS modules.
- Articles and News & Events public/admin interfaces added with shared lifecycle and localized routes, pending final CI and live integration. Next: project archive dynamic reading/visibility and media safeguards; then Team/Talent/forms.
- Owner-authorized two foundation migrations applied to non-production Supabase and public REST verified. Owner admin role assigned with separate authorization; live sign-in/write verification still pending. Project published-only dynamic discovery and preview separation implemented; image limit and safe media workflow are next.
- Project image max-three, batch validation/partial failures, lifecycle constraints and upload UI improved and staged. Secure private storage and shared media remain next; hosted new migration requires separate authorization. Owner-only preview snapshot exists for live admin QA.
- Private project storage read rules and role-aware frontend download are staged; no hosted bucket change. Next shared library and editorial covers, then Team/Talent/forms. Secure-storage live verification requires owner authorization.
- Central library and editorial cover references implemented in code/staged schema; full CI and separate hosted verification pending. Next Team/Talent/forms, then analytics and release QA.
- Team CMS and localized public Team/Talent landing pages are staged; no recruitment form submission yet. Next secure form API, CAPTCHA/rate limiting, status pipeline and privacy review; pending hosted schema approvals are independent of branch development.
- Secure form schema and server-side validation/CAPTCHA/rate-limiter groundwork staged, tests run on disposable DB/local runtime; public form activation and admin queue remain next. Owner login/Auth settings have separate explicit user instructions; continue independent work without bypassing security.

2026-12-31: localized collaboration/recruitment UI and separate admin queues implemented on branch, pending full CI. Actual owner password authentication and draft insert/update confirmed in authorized dev; finish synthetic publish/unpublish/cleanup and logout. Forms remain inactive until privacy approval, hosted migration/Edge deployment, real provider and in-region test. Continue analytics and SEO without waiting on those gates; see PROGRESS.md.
- CI 203 verified UI/submission queues; 50% (10/20) branch milestones complete. Proceed with aggregate, privacy-minimal Analytics; do not generate or imply real web traffic before instrumentation is authorized and collecting.
- Operational analytics report staged; package #13 still partial until real traffic/behavior/conversion collection and hosted gate. Follow docs/24_ANALYTICS.md; no tracking or provider activation without privacy and authorization.
- CI 204 operational analytics green. Staged opt-in aggregate traffic measurement next; not activated. Actual coverage, Search Console data, valid conversion denominator, retention enforcement while disabled and AI interpretation remain gates.
- CI 205 traffic increment green; SEO HTML-first adapter, published-only sitemap, client metadata and crawl gates staged. Actual host integration, content verification, search console and full locale/core page QA remain. Do not activate indexing until release approval.
- CI 206 SEO staging green. Four translated homepage locales and language-preserving navigation implemented; staged localized home sitemap/hreflang. Continue About/Services/Projects and CMS localized content handling. Existing Persian-only links are transparently marked until translation complete.
- CI 207 homepage four-language green. About and Services now translated with actual locale prefix routes, explicit original design and localized core nav/SEO, lazy loaded. Next Projects UI and CMS per-locale content workflow, then themes/performance/security.
- CI 209 confirms About/Services corrected lazy-load layout check. Project archive/detail four-language UI and locale data foundation staged; actual published translation reader/manager edit/publish and sitemap/hreflang remain. Original project records unchanged, strict source revision gate hides stale translations.
