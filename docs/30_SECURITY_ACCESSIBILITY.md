# Branch security and accessibility audit — 2026-12-31

## Scope and reproducibility

This increment secures the existing portable Node HTML adapter and improves keyboard/semantic/color accessibility without replacing the Human-made visual direction. The tested site is a local release candidate with synthetic HTTP fixtures; no real customer, project, applicant, or hosted session is used. No new hosted migrations, environment changes, preview deployment, publication, paid service, or main merge.

`node scripts/accessibility-audit.mjs --dist dist --assert` runs pinned development-only axe-core 4.10.3 on 20 public/private route/state families, each in Light and Dark with alternating 390×844 mobile and 1440×900 desktop Chromium viewport (40 states). Four home locales, content/archive/detail, team/talent, disabled forms, login/recovery and two authenticated mock CMS workspaces are represented. External network is blocked or simulated; CSP injection is bypassed only in the isolated axe context. Dedicated normal-browser CSP tests do not bypass it. A failure detected by axe fails CI; manual-review/incomplete signals are preserved in its full JSON artifact.

Baseline had 406 contrast-node occurrences and 12 nested complementary-landmark occurrences (not unique defects). Changes include accessible contrast of muted ink/gold on light backgrounds, preserving authored dark palette; contextual notes no longer create nested complementary landmarks; admin sidebar and main are correctly distinct; admin search label, keyboard-visible localized skip links with focus targets, and a non-colour link cue. Existing motion/design is kept.

## Portable adapter browser security

- HTML responses use a restrictive Content-Security-Policy: default none, exact SHA-256 on the single marked constant theme bootstrap, self script resources and configured CAPTCHA origin only. No unsafe-inline or unsafe-eval script permission. Script attributes disabled. Build metadata provides a validated exact HTTPS API origin, and CAPTCHA origin is only permitted if explicitly configured.
- Style attributes used by existing motion remain allowed; external stylesheet elements are self only. Image blob/data allow the existing media mechanism and Vite assets; font data is limited to the font directive because the actual build includes two intentional Vite-inlined fonts. No blanket data/script allowance. Object/base/worker disabled; frames denied unless the exact configured CAPTCHA origin, frame-ancestors none, form-action self.
- HTML also sends nosniff, DENY framing, restricted permissions policy, strict-origin-when-cross-origin for public and no-referrer for private/review/admin; private HTML also contains no-referrer and noindex. No HSTS or host/CDN configuration is changed. The actual future host must demonstrably preserve the headers.
- Normal Chromium tests on the actual local Node adapter verify theme bootstrap, simulated published REST and image blob, manager login/session restoration and logout, then verify intentional inline script injection is blocked. This is not a real hosted Auth, CAPTCHA or external penetration test.

## Dependency evidence

The standard npm registry audit bulk endpoint returned HTTP 503; it is not reported as a successful npm audit. An actual OSV querybatch run on exact deduplicated lockfile package names and versions, including development packages and the new pinned axe package, returned 194 results for 194 queries with zero advisory IDs. See `30_DEPENDENCY_AUDIT.json`. This is a point-in-time database lookup, not a guarantee of absence of vulnerabilities. No runtime dependency was added.

## Remaining acceptance

Automated accessibility does not prove WCAG conformance. Manual review of incomplete contrast/background cases, assistive technology (screen readers), actual mobile/iOS devices, actual translated content, hosted headers/security and authenticated role boundaries remain release gates. Existing disposable database RLS/negative checks still run with CI; hosted least-privilege migration and owner full lifecycle still require the previously recorded approvals/acceptance. No security bypass, fake live data or claim of production readiness.

Final local accessibility audit: all 40 states executed successfully, 1,468 rule-state passes, zero detected violations. Manual review remains for 315 contrast-node occurrences; aria-prohibited-attr and link-in-text-block incomplete signals were resolved by removing a meaningless generic-div label and adding an underline to content links. State-level evidence is in `30_ACCESSIBILITY_AUDIT_SUMMARY.json`; complete audit JSON is produced by CI.

Local checks: 30 public candidate browser tests (including two strict-CSP tests), four keyboard/landmark browser checks on final review build, eight configured mocked-form browser checks (including two strict-CSP provider-origin tests), 12 Node HTML/HTTP/security/budget tests passed; the candidate suite was run just before the final semantic-only div/link corrections, which were re-audited in all 40 states. The full CI regression (including actual disposable PostgreSQL/Deno, full browser suites and final artifact audit) is pending; no progress count is promoted until CI succeeds.

CI 216, commit b7d5e6f51bd4be1d77e680b67308ceb6d63317f7: https://github.com/stampitehran-ux/Kikiz.ir/actions/runs/52984806284 verified all 40 states with zero detected violations, 216 browser passes, six intentional skips, 23 Node tests, actual disposable PostgreSQL, Deno and all four builds; confirmed branch milestone #19, not hosted/physical QA.
