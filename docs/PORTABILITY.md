# Package 21 · Infrastructure dependencies and portable serve

## Acceptance

For this increment, identify dependency sources, failure behavior and alternatives. Build from the lockfile with synthetic API settings and serve the candidate in an isolated directory using Node, with indexing disabled. Exercise a slow and then interrupted public content request through the real HTTP adapter and require a distinct 503 before a clean 404 retry. Retain the current SEO, security, accessibility and browser checks in CI.

Package 21 also requires a disposable independent stack with Auth, REST, Storage and Edge, plus an approved hosting and network fallback. Verify recovery and role boundaries, record regional reachability, and keep the package open until that evidence exists. No credit is added for this increment.

| Dependency and source of truth | Criticality and failure | Fallback or replacement | Validation |
| --- | --- | --- | --- |
| Node HTTP adapter and Vite output. See `server/node-adapter.mjs`, `vite.config.ts` and `scripts/precompress.mjs`. | Required for HTML-first delivery and index decisions. Static artifacts suffice for a noindex shell. | Serve the same artifact on a compatible Node host behind an approved proxy. Keep review protected and explicit release gates off. | Isolated loopback test exercises HTML, asset, robots and sitemap. Canonical/TLS and proxy behavior on a target host remain open. |
| Supabase development Auth. See `src/lib/supabase.ts` and versioned migrations. | Required for manager login, recovery and authorized writes. Outage stops those workflows. | Restore identities and rehearse an independent Supabase Auth and SMTP installation with disposable accounts. Preserve role and session controls. | Prior owner-assisted development login and logout. No independent Auth stack tested here. |
| Supabase REST/PostgreSQL. See `supabase/migrations/` and `server/public-seo-data.mjs`. | Required for published CMS content and manager workflows. A failed public fetch must not be shown as confirmed absence. | Self-host a compatible PostgREST and PostgreSQL with identical schema and grants. Keep a noindex shell while service is down. | Local HTTP verifies partial response, 503 and clean 404 retry. CI covers RLS and roles in disposable PostgreSQL. No independent PostgREST verification. |
| Supabase Storage and Edge. See media policies, `supabase/functions/` and `docs/23_SECURE_FORMS.md`. | Storage outage interrupts media reads and uploads. Edge outage stops forms or opt-in collection. | Restore verified private objects alongside database metadata. Run compatible local Storage and Edge with synthetic data. Keep forms and collection off until accepted. | CI has disposable SQL/Deno and synthetic API evidence. Full Storage/Edge gateway and backup restoration with an independent stack remain open. |
| ALTCHA. See lockfile, local Worker and form contract. | Optional while forms are disabled. A failed proof blocks submission. | Retain locally bundled ALTCHA and server checks. Provide only an approved private contact channel during an outage. | The integrated form browser and Deno/SQL tests cover local proof, quota and replay. Physical devices and region remain open. |
| Fonts, icons and application libraries. See `package.json` and lockfile. | Runtime JS/CSS and fonts are served with the site. Estedad, Lato and EB Garamond use bundled Fontsource assets. Lucide icons are bundled. CJK rendering depends on platform fonts. | Preserve the checked build and license notices for redeployment. Test the CJK fallback on representative devices. | Isolated candidate test serves a local JS asset. Earlier browser evidence covered local fonts and selected static routes. |
| Hosting, DNS, TLS and CDN. See `docs/25_TECHNICAL_SEO.md`. | DNS and TLS are critical to public access. CDN is optional for local assets. | Restore equivalent delivery behind an approved reverse proxy with valid certificates and owned DNS. Rehearse cache and redirect behavior before any change. | Current provider, delegation and configuration unverified in this increment. No live probing or regional availability claim. |
| SMTP and email. See Auth recovery flow. | Required for recovery delivery. Failure needs an owner-approved account recovery route. | Validate independent SMTP, delivery and domain authentication with synthetic mail. | Provider and delivery from Iran unverified. |
| npm, GitHub Actions, Chromium, Deno and PostgreSQL tooling. See lockfile and `.github/workflows/branch-validation.yml`. | Build and validation dependencies. Registry or runner outage delays a fresh build. | Retain a verified artifact and pinned dependency cache. Run equivalent checks on an approved runner. | A locked build and CI are reproducible within available network/cache. Cold offline bootstrap unverified. |
| Analytics, Search Console and AI. See roadmap and analytics docs. | Optional. Traffic needs consent and a functioning Edge/DB pipeline. Search Console CSV is a manual source. No external AI provider required for deterministic observations. | Keep collection disabled on outage, display evidence gaps and use local rules. | CI checks synthetic paths. Live collection, provider activation and external reachability remain separate. |

## Reproduce locally

Build with Node 22 or later, the checked lockfile, no local environment files and synthetic settings from a disposable checkout.

```sh
npm ci
VITE_SUPABASE_URL=https://fixture.invalid VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_synthetic \
  VITE_KIKIZ_REVIEW_PREVIEW=false VITE_KIKIZ_RELEASE_CANDIDATE=true npm run build
node --test server/tests/portability.test.mjs
```

For manual inspection, start `HOST=127.0.0.1 PORT=4174 KIKIZ_SEO_RELEASE_ENABLED=false node server/node-adapter.mjs` with the resulting `dist` and four `server/*.mjs` files. Open `http://127.0.0.1:4174/about`. Expect noindex, local assets and no public sitemap. The interruption test routes the production reader to an HTTP fixture confined to loopback. This verifies the adapter's response to interrupted REST reads. Full backend equivalence, the hosted configuration and in-region tests remain open.
