# Package 24 — Architecture, interfaces and technical debt (initial verified map)

Evidence base: commit [6b10eb814204f5566d94871116d570cc5ad88bdf](https://github.com/stampitehran-ux/Kikiz.ir/commit/6b10eb814204f5566d94871116d570cc5ad88bdf), [CI 228](https://github.com/stampitehran-ux/Kikiz.ir/actions/runs/53132818579). This is a documentation increment, not a new architecture or a full import graph audit. No package credit yet. Keep the existing React/TypeScript/Vite application and modular monolith, Postgres migration lineage, approved visual design, and one review-branch writer. No production or hosted changes.

## Acceptance criteria / definition of done

1. Identify actual domain entry points, data ownership, external dependencies, API/RPC contracts and authorization boundary; cross-check source and domain documents, distinguish staged from hosted.
2. Verify directional import boundaries and identify actual cycles or coupling; do not infer circularity from file size. Record a reproducible dependency check and any exclusions.
3. Prioritize debt by evidence/risk; perform only demonstrated, small, reversible targeted fixes, retaining public behavior, access checks, accessibility, visual design and locale contracts.
4. For schema-affecting fixes use forward migrations (no modification of already applied history), prove upgrade/fresh-install path and grants/RLS with disposable database, and document recovery/rollback. No real data or schema change without separate authorization.
5. Run relevant real regression checks on the final integrated changes and verify branch CI; document changed files, exact commit, results and known gaps. Package 24 earns credit only after these criteria are supported, not merely this map. Production readiness remains a separate gate.

## Observed module map and contracts

| Boundary / entry point | Owned contract and dependency direction | Access and failure requirements |
| --- | --- | --- |
| Public navigation and homepage: `src/App.tsx`, lazy-loaded page modules, `src/lib/locales`, `HomeLocale`, `ThemeSwitch`, `SkipLink` | Public route composition, FA/EN/AR/ZH and theme/layout. Admin pages lazy-loaded. Shared visual tokens/copy; page modules call typed content access. | No manager credentials in public contexts, no fabricated content, preserve loading/error/empty and RTL/reduced-motion behavior. |
| Manager workspace: `src/admin/AdminWorkspace.tsx`, `AdminProjectsPage`, `AdminThinksPage`, `AdminProjectTranslationsPage`, `AdminTeamPage`, `AdminSubmissionPage`, `AdminAnalyticsPage`, `MediaLibrary` (route imports observed in App) | Workspace owns navigation and Auth UX, domain modules own lifecycle/editor state. `src/lib/supabase.ts` owns shared transport/session and domain API entry points. | Server Auth check and trusted app_metadata role, database grants/RLS authoritative; browser cache is not authority. Preserve deny on expired/invalid roles. |
| Projects: `src/lib/supabase.ts` -> `/rest/v1/projects`; archive/detail modules | Projects own immutable slug, lifecycle, sort, source revision, copy and shared media references. Draft/publish/archive/delete through manager, public SELECT explicit published columns. | No public actor IDs; role/column and optimistic writes verified against disposable database. |
| Project locales: same transport -> `project_translations`, POST `/rest/v1/rpc/save_kikiz_project_translation` | Composite project_id/locale; manager sends expected source and translation revisions and allowed field object; parent owns slug and media; separate SEO and media copy. | Stale source revision hides translation, no public writes or automatic republish. [Domain contract](27_PROJECT_LOCALES.md). |
| Editorial: `src/editorial/ThinksPage`, `src/admin/AdminThinksPage`, transport -> `editorial_entries` | Shared kind (THINKS/article/news/event), locale, translation group, publication state and event time; typed public summary/detail and manager editing. | Published-only locale variants, public fields explicit, no hidden audit/actor columns or unsafe injected HTML. |
| Team: `PeoplePage`, `usePublishedTeam`, `AdminTeamPage`, transport -> `team_members` | Locale-specific profile/name/role/bio and portrait reference, order, lifecycle; not a count of unique people. | Published profile only; manager edits validated and unauthorized writes denied. |
| Media: same transport -> `/storage/v1/object/project-media`, authenticated object reads and manager list | Shared project-media bucket; up to 3 project images, editorial cover/team portrait reference; DB owns visibility and metadata. | Private storage policies, role and referenced-path guards; preserve upload bounds, never bypass on unavailable Storage. |
| Public collaboration/recruitment: `SubmissionPage`, `src/lib/submissions.ts` -> POST `/functions/v1/submit-kikiz-inquiry` | Explicit consent and ALTCHA issuance/submission; server owns validation/atomic quota/replay, service-only RPC and persistence. Manager queue GET/PATCH `kikiz_submissions` for authorized status workflow; no public direct insertion. | Local worker, no third-party CAPTCHA; no manager cookie/token in request. Proof/consent expiry and fail closed. Staged and disabled; see [form contract](23_SECURE_FORMS.md). |
| Analytics: `AdminAnalyticsPage` and typed transport -> POST manager RPCs `kikiz_admin_analytics`, `kikiz_admin_traffic`, `kikiz_admin_followup`, `kikiz_admin_search` and `kikiz_import_search` | Bounded reporting periods, group/aggregate source metrics and source-data import. Consent-gated traffic is optional; rule observations distinguish zero from unavailable. | Invoker/role checks, strict shape validation, no raw application PII from report, no fabricated conversion or AI claim, no external AI activation. [Analytics contract](24_ANALYTICS.md). |
| HTTP delivery/SEO: `server/node-adapter.mjs` -> `server/seo-handler.mjs` -> `server/public-seo-data.mjs`, `server/security-headers.mjs` | Node serves locally built Vite artifact; HTML-first metadata, public only REST project/editorial/team/translation source, escaped content and canonical/sitemap. This is not full React SSR. | Publishable key only, explicit status/field validation, timeout, 503 distinct from clean 404, preview noindex, explicit canonical/release switch. [SEO contract](25_TECHNICAL_SEO.md), [portability](PORTABILITY.md). |

Shared transport is a potential coupling hotspot: direct examination of `src/lib/supabase.ts` confirms session/Auth handling plus project, editorial, team, media, reporting, submission queue and translation request functions in one file. The distinction between public read and privileged authenticated write is security-critical. Extraction is not automatically required; first establish a behavior-preserving dependency graph and targeted contracts. The frontend and HTML adapter intentionally have separate REST readers; proof of consistent publication/metadata behavior matters more than unifying code.

## Migration and dependency ownership

- `supabase/migrations/` is schema source of truth. The project/editorial/team/locale, private media and submission/analytics models own their tables/grants, while audit records and server-only functions protect cross-cutting actions. Actual current hosted migration application must be reverified if authorized; the branch includes later staged changes.
- `20270101013143_form_altcha_replay.sql` adds private `kikiz_form_guard` issuance and used_proofs, `reserve_kikiz_altcha` and `submit_kikiz_altcha`; keep service route, table privileges, expiry and request concurrency consistent. No hosted activation authorized.
- Dependencies/register and fallback evidence already in [PORTABILITY.md](PORTABILITY.md); restore practice in [RECOVERY_DRILL.md](RECOVERY_DRILL.md). Do not duplicate them. Forward-only migration plus restored disposable test environment before risky changes. Do not copy production data, secrets or provider keys into Git.
- Recommended direction: UI -> domain functions/types -> shared transport -> authorized API; server-only Edge and database enforce grants/state; public SEO consumes explicit published data, not admin modules. Mark as an architectural target; full import graph, cycle count and parity audit remain unverified.

## Prioritized debt / follow-up

| Priority and evidence | Next action / acceptance |
| --- | --- |
| P0 security (package 22/12 dependency): client session remains script-readable; copied unused ALTCHA proof not server-revoked on browser consent withdrawal; late rejection may consume reserved quota. | Preserve disabled forms, review session/RLS/CSRF/MFA and proof lifecycle separately under security gates; no client-only privilege workaround. Reference SECURITY.md and 23_SECURE_FORMS.md. Do not duplicate remediation in package 24. |
| P1 transport coupling: observed many domain API functions and Auth/session code in one module. | Measure imports/cycles and establish read/write/authorization contract tests; extract only an evidenced boundary if it reduces coupling without eliminating runtime validation or altering auth. |
| P1 client/SEO server publication parity: both `src/lib/supabase.ts` and `server/public-seo-data.mjs` select/filter published records. | Compare explicit DTO fields and locale/revision/failure semantics in existing tests (including 59-route SEO crawl). Keep separate adapters if justified; prevent new field leaks and false 404. |
| P1 migration parity: actual independent Supabase and regional connectivity unavailable in last portable test. | Follow package 21 independent disposable test plan; no source-of-truth drift or hosted migrations without authority. |
| P2 route root: `src/App.tsx` contains route composition and home feature functions with lazy modules. | Measure dependencies/build/visual behavior before any extraction. Keep current accepted visual arrangement; no refactor for appearance alone. |

## Evidence and outstanding work

Inspected targeted current source entry points and existing domain docs: `src/App.tsx`, `src/lib/supabase.ts`, `src/admin/AdminWorkspace.tsx`, `src/lib/submissions.ts`, `server/node-adapter.mjs`, `server/public-seo-data.mjs`, `server/seo-handler.mjs`, the ALTCHA migration, package manifest and linked docs. No full repository scan. CI 228 applies to the application baseline; this documentation-only increment changes no executable code and avoids redundant heavy tests. Dependency-graph/cycle check, exact migration-wide contract inventory and evidence-based targeted debt fix/regression still open. Record actual model and test evidence for subsequent code work. Development completion stays 16/27; no release gate earned.

## Application import check

Run `node scripts/check-architecture.mjs` after `npm ci`. Add `--graph` to print the source, target, line and kind of each local reference. Run `node --test scripts/check-architecture.test.mjs` for the fixtures. The branch workflow runs both after installing dependencies.

The check uses TypeScript resolution with `tsconfig.app.json`. It walks application modules in `src/` and follows runtime imports, re-exports, literal dynamic imports and the local worker pattern. Type-only edges and assets are excluded. An import into `src/admin/`, `src/AdminProjectsPage.tsx` or `src/lib/admin-recovery.ts` from public or shared code fails. The explicit exception is the list of lazy admin page entry points in `src/App.tsx`. Reported cycles include a concrete path. Nonliteral dynamic imports and unresolved relative code imports fail the check.

Verified against `f3a6ccb` on Node 24.24.0. The graph contains 59 application modules and 152 local references, including 22 lazy imports and the local submission worker. There were zero cycles and zero boundary violations. Three fixtures passed, covering the accepted lazy route, type-only imports, a lazy cycle through shared code, eager admin access and unresolvable imports. The shared Supabase transport has 17 incoming references. It remains a candidate for contract testing before any extraction. No application refactor was needed.

The graph records calls to the external-to-`src/` proof module without walking its internals. It does not cover package internals, arbitrary bundler plugins or generated chunks. It checks module boundaries, while authorization and published visibility remain covered by their runtime and database tests. Client and server DTO parity and a migration-wide contract inventory are still open. No package credit is added.

## Public reader contracts and migration lineage

Browser and SEO readers use the same four REST tables with explicit, audience-specific projections, a publishable key and a published status filter. The anonymous column ceiling is defined by `20261231201913_public_cms_read_columns.sql`. Manager operations retain their existing role and database authorization.

| Data owner and interface | Migration lineage in order | Disposable verification |
| --- | --- | --- |
| Projects, project REST CRUD and private Storage | 20261231051741 foundation, 20261231051818 records, 20261231051839 grants, 20261231103730 public policy, 20261231112652 media/publication guards, 20261231112702 private objects | CMS least privilege, project media guards and private Storage suites |
| Editorial CRUD, translations by group, and team profiles via REST | 20261231103743 editorial, 20261231112709 covers, 20261231113116 team, 20261231113532 privileges and foreign keys | Editorial RLS, cover, team and CMS least privilege suites |
| Localized project copy, parent revision and `save_kikiz_project_translation` | 20261231133700 locale records, 20261231134900 editor, 20261231201913 invoker validator and public columns | Translation and revision tests, browser and 59-route SEO crawl |
| Submission Edge, manager queue and service-only proof RPCs `reserve_kikiz_altcha` and `submit_kikiz_altcha` | 20261231115238 foundation, 20270101013143 proof claims and quotas | Secure submissions, ALTCHA SQL and Deno/PostgreSQL race tests |
| Manager reporting RPCs for analytics, traffic, follow-up and Search Console | 20261231123200 analytics, 20261231124000 traffic, 20261231150044 cohort/retention, 20261231150954 Search Console import | Analytics, traffic, cohort/retention and Search Console SQL suites |

CI applies all 19 migrations in filename order to a disposable database. The inventory tracks source history and leaves installed hosted versions unverified. No migration changed in this increment.

The browser editorial list, detail and alternate queries now require nonblank body text, matching the existing SEO queries. The browser detail also rejects a blank body in a returned row. Previously, a row marked published with whitespace-only body could appear in the browser while SEO excluded it. List and alternate projections still omit the body.

Run `node --test server/tests/public-data-contract.test.mjs`. Two tests exercise the actual readers with intercepted requests. They check 19 anonymous projections against the existing column grant migration, including explicit status and authorization headers. The editorial fixture checks publication, whitespace, absence and outages. The editorial fixture fails against the prior browser transport. The revised tests and nine existing SEO handler tests passed locally on Node 24.24.0.

Delivery-specific DTO requirements still differ, including dates and complete localized media required for indexing. Complete field-by-field translation parity and upgrade from an identified deployed schema remain unverified. The tests exercise reader contracts with synthetic responses, and the existing SQL suites cover roles and grants. Package credit is unchanged pending the remaining evidence.

## Package 24 acceptance evidence

The public translation contract now checks exact summary and detail projections, English/Arabic/Chinese eligibility, published parent and child, matching source revision, expected media text and detail lists, and rejection of unsupported locales. The browser and SEO gates use the same fixtures. The earlier projection test covers all four REST tables and rejects actor columns and wildcard selections.

The last documented development checkpoint covers eight migrations through `20261231112709_editorial_media_covers`. CI starts from its disposable bootstrap, seeds a synthetic draft and actor at that checkpoint, applies the eleven later migrations, verifies persistence and anonymous row/actor-column denials, and then runs the existing role and translation tests. It checks a reproducible upgrade from the repository's historical prefix. The exact installed hosted schema, provider defaults and any drift still require release authorization and separate validation. The recovery procedure remains in [RECOVERY_DRILL.md](RECOVERY_DRILL.md).

The dependency graph, contract and migration inventory, targeted editorial eligibility fix, translation fixtures and disposable upgrade provide the package's development acceptance evidence when this commit's branch validation succeeds. This increment changes no application behavior or migration. Release readiness and approval gates remain separate.

### Verified development acceptance

[CI 232](https://github.com/stampitehran-ux/Kikiz.ir/actions/runs/53136945326) passed on [07117ff](https://github.com/stampitehran-ux/Kikiz.ir/commit/07117ff8451c5195f744dd7eda84e15709513895). All three public-contract tests passed and the disposable PostgreSQL 17.12 upgrade preserved its synthetic draft and denied anonymous access to its unpublished row and actor columns. The job passed the existing authorization, translation and Deno regressions.

The two earlier browser timeouts were addressed in the tests. Locale coverage is split into one test per locale and page, retaining six widths, all assertions and the screenshot for each case. The SEO fixture closes remaining HTTP connections after its assertions. Fifty-four focused Chromium runs passed locally, with three repetitions per desktop and mobile scenario. Integrated CI passed 252 browser cases with six intentional skips, 40 Node cases and 42 automated accessibility states without detected violations. There were no browser test timeouts in that run.

Package 24 has development credit. Actual hosted schema and release upgrade verification remain part of release acceptance.

## KIKIZ Intelligence — Central Learning Brain (owner-approved future-state decision, 2027-01-02)

**Status: conceptual, ON HOLD for execution.** Owner approval defines a long-term shared intelligence layer across the KIKIZ ecosystem and business functions, not a feature owned by KIKIZ Menu. Website First Directive v1.1 and Credit Optimization v3.0 remain in effect. This addendum is planning documentation only: it neither adds a development package to the current 27-package website roadmap nor authorizes implementation, connections, training, data collection, schema changes, deployment or spending. Website-approved AI Insights remains a bounded website feature, not evidence that the ecosystem brain already exists.

### Purpose and potential scope

Potential authorized data sources include KIKIZ Menu, Stampi, Rezervno, FoodCost Intelligence, Talent Network, Staff Connect, the website, KIKIZ Lab, and documented project records. In the future, evidence-based analytical and learning outputs can assist the launch, consulting, marketing, product development, menu engineering, HR, operations and cost-control functions. These are potential sources and consumers, not current integrations or verified access. Owner conceptually approved the six service categories and portfolio case-study structure; intelligence may eventually support all six as a cross-cutting layer, not a seventh current service or a public operating-performance claim. Final brand copy and actual business records remain subject to owner approval.

### Proposed architectural principles (not an implementation specification)

- Learning-first: versioned data/event contracts, provenance, source ownership, quality checks, and evaluation before learning or issuing recommendations. Continuous AI/ML/MML learning means authorized, reviewed and measured retraining/evaluation, not unbounded automatic changes.
- Incremental product connection only after separately approved scope, consent/purpose and retention review, access controls, usable source quality, and evaluation gates. Each domain remains authoritative for its records and business rules.
- Logical future flow: domain-owned events or minimum authorized aggregates → validation, provenance and policy enforcement → isolated learning/evaluation layer → role-scoped evidence-based recommendations → human feedback and controlled improvement. Do not copy entire databases or provide unrestricted cross-business access. Define a shared vocabulary, contracts and version evolution before integration.
- Business/tenant isolation, least privilege and privacy by design: no personal candidate, customer or staff data sent to third-party services without explicit permitted purpose and authorization. Distinguish business aggregates from personal/sensitive data and respect deletion/retention. No implicit training rights for existing client data.
- Use observed evidence, uncertainty, source references and evaluation against real outcomes; human approval for sensitive hiring, financial, operational or business decisions. Do not invent statistics or imply causal certainty.
- Provider-neutral design, local/rule-based fallback where appropriate, budget controls and reduced dependence on unavailable overseas services. No paid services, new external data sharing or provider activation without approval.

### Compatibility review of existing website architecture

The existing website-oriented modular boundaries, authoritative Postgres grants/RLS, explicit public-only DTOs, consent-gated aggregate analytics with evidence/availability distinction, and documented domain data ownership provide compatible conceptual foundations. This was a targeted read of the existing architecture document, not a review of other product repositories or proof of cross-product interoperability. The current website is not a shared learning platform. Shared event vocabulary, cross-domain tenant authorization, provenance/consent lifecycle, training inputs, evaluation and model lifecycle, incident/rollback and integration contracts are **unverified/design pending**. Keep present backend, database, Auth and public site behavior unchanged. No integration with any held product, no model training, no cross-product research, no production or main change. Any future phase needs a separately approved scope, acceptance criteria, validated source agreements, privacy/security design, a cost budget, and real evaluation before release.
