# Performance increment — 2026-12-31

## Scope
Continue the existing design branch without changing approved art direction, public SEO, private Auth or hosted infrastructure. Separate the **local lab** and **artifact budget** from real-world Core Web Vitals. The site has not been published; no real visitor or Search Console data exists for the release candidate. Google documents the field targets at the 75th percentile (LCP <= 2.5s, CLS <= 0.1, INP <= 200ms) at https://web.dev/articles/vitals; lab values are diagnostic, not field certification.

## Changes
- Route-level chunks: homepage no longer eagerly imports public editorial or People pages and their CSS. Shared team hook extracted; localized Suspense feedback for independent routes, SEO/RTL/theme/return links preserved. Homepage fetches at most three published projects and six published team profiles, only selected-language translations outside FA (FA requires no translation query); archive/directory retain full reads. Same defensive published/revision filters, publishable credentials, no fake project data.
- Public private-bucket blob images only fetch when within 700px of the viewport, with eager actual detail cover and admin images unchanged. Observer disconnects after first approach, AbortController/URL cleanup and no credential fallback preserved. Gallery/portrait loading placeholders match existing aspect ratios; cover reserves a bounded 16:9 placeholder, actual dimensions may differ because approved media dimensions are not yet stored. No destructive crop or invented media.
- Build-time gzip and Brotli precompression of immutable JS/CSS only, no additional dependencies. Local portable HTTP adapter serves variants after Accept-Encoding negotiation, correct q-value exclusions, Vary, content type, length, immutable cache, HEAD and identity fallback. Direct `.br`/`.gz`, traversal and unsupported asset extensions are refused. Dynamic HTML remains no-store and uncompressed; no protected data or credentials in static assets. Node adapter not deployed; production caching/compression requires approved host integration and actual verification.
- CI candidate artifact gate includes initial scripts/styles and any module preloads. Budgets: JS <=400,000 raw /132,000 gzip bytes, CSS <=90,000 raw /25,000 gzip bytes, total initial Brotli <=150,000 bytes. Decoded variant must exactly match original. This is a deterministic regression budget, not an absolute device speed guarantee.

## Reproduction
Build candidate using existing safe public configuration (see workflow, review false, candidate true; no form/traffic activation). Use `node scripts/performance-lab.mjs --dist dist --runs 3` (optionally `--chromium` local executable). Runner uses actual localhost portable HTTP adapter with releaseEnabled=false, 390x844 cold contexts, simulated 1.6 Mbps download/0.75 Mbps upload, 100ms latency, 4x CPU throttle, Chromium 131. Empty published CMS fixture intercepted; every other external URL blocked. Captures initial same-origin asset transfer bytes, FCP/LCP, CLS session-window maximum, timings and a single theme interaction event sample (not INP). It does not send any metrics externally. Report median of 3 samples. Use identical browser/network profiles for before/after; machine load, loopback and fixture affect results.

The baseline is verified commit 26e35f5d0f5ce09ae329ea5eabf3e96fdfa2bcff, candidate built before edits and measured with its uncompressed HTTP adapter. The optimized candidate is measured after changes. Raw build artifacts and local test fixtures not committed; anonymized synthetic sample JSON retained separately.

## Measured result (final local candidate)
Actual artifact bytes before -> after: initial JS 416,696 -> 379,432 (-8.9%), gzip 136,389 -> 125,184 (using recorded gzip/actual build sidecars); initial CSS 102,833 -> 86,203 (-16.2%). Final initial Brotli JS 116,740 + CSS 21,075 = 137,815 bytes. Budget passed. Actual local network measured below, including fonts and all fetched static assets, not only initial JS/CSS.

| Local route | LCP before / after (ms) | FCP before / after (ms) | CLS before / after | All asset wire bytes before / after |
|---|---:|---:|---:|---:|
| Persian homepage | 4194.8 / 2400.0 | 1403.5 / 535.0 | 0.026 / 0.026 | 677,813 / 296,099 |
| English THINKS | 3755.3 / 2049.7 | 1380.9 / 532.3 | 0.027 / 0.017 | 650,337 / 283,118 |
| Admin login | 4137.5 / 2050.4 | 1366.3 / 536.2 | 0.015 / 0.015 | 711,190 / 291,969 |

Home wire assets down 56.3%, LCP 42.8% faster in this lab; editorial 56.5% fewer wire bytes and 45.4% shorter LCP; admin login 58.9% fewer wire bytes and 50.4% shorter LCP. All three measured median LCPs fall under 2.5s in this fixture, not a guarantee of field results. Home long-task-after-FCP proxy 618 -> 782 ms (earlier FCP changes the observation interval and the proxy is not standard TBT); theme interaction single event 88 -> 72 ms, wall timing 174 -> 207 ms. Main thread work and font transfer remain opportunities; do not claim all measures improved or INP passed. Full per-run observations and exact method in `docs/29_PERFORMANCE_LAB_RESULTS.json`.

Actual HTTP candidate and budget Node tests passed (10 including existing SEO handler/HTML and new negotiation/artifact budget). 28 candidate browser checks passed, including explicit post-scroll public media and separate route chunk loading. Remaining: full review/CI, physical device, real network and content, approved host compression, Search Console/RUM field CWV/INP when authorized. Never expose real user data or collect traffic until owner authorizes.

Full local review regression completed: 168 passed, six existing intentional skips, zero failures, including desktop/mobile theme/Auth/CMS/editorial/locale/scroll/media/navigation. Actual final candidate 28 browser passes, 10 Node checks. All measurements above are local with explicit fixtures. Full isolated configured forms/traffic suites and GitHub CI follow.

Final local regression total: 168 review +28 isolated public candidate +6 configured synthetic forms +6 configured synthetic traffic =208 browser passes, six existing intentional skips, zero failures; 10 relevant Node/actual HTTP/HTML/budget checks and four builds. Full CI pending. No new dependencies; no hosted changes.

CI 215 verified: 208 browser passes, six intentional skips, 21 Node/HTTP/HTML/budget tests, all four builds, Deno and actual disposable PostgreSQL. Package 18 branch-only milestone complete; user informed. No actual hosted or field performance claims.
