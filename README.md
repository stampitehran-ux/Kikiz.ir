# KIKIZ — Human-made / Field Notes

This branch is the first implemented homepage pass for the approved **Human-made / Perfectly Imperfect** direction. It is intentionally isolated from `main`.

## Visual direction
- Paper-led editorial canvas, with blue as the primary signal and yellow used only for small annotations.
- Asymmetric composition, large typography, field-note labels and custom hand-drawn SVG studies.
- The hero floor-plan / guest-flow sketch and the Think / Build / Grow connector draw in response to scroll progress.
- Motion respects the user's reduced-motion preference.
- Mobile navigation is functional; the mobile layout is independently composed rather than compressed from desktop.

## Typography
- Persian / Arabic: Estedad Variable, bundled locally with Fontsource.
- English primary: Lato.
- English editorial accent: EB Garamond.
- Monospace metadata: system Courier stack; no runtime Google Fonts dependency.
- Amiri and Peyda are not active fonts.

## Run locally
```bash
npm ci
npm run dev
npm run build
npm run test:e2e
```

## Current scope and known gaps
- This is a homepage design iteration, not the complete multi-page website or the final CMS-connected release.
- Project rows are typographic placeholders until approved images, verified case-study copy and metrics are supplied.
- The language switcher and Light / Dark / System themes are not yet implemented.
- Talent Network is presented as a candidate-facing KIKIZ initiative; there is no employer portal or job-board functionality in this pass.
- Full accessibility, performance, SEO, privacy/security and Iran-network validation remain release gates.

## Source and release boundary
The branch is based on the V8.1 source snapshot and is **not** a byte-for-byte import of all historical ZIP archives. Some original preview files and brand assets remain outside the repository. Do not describe this as V10 or as the final launch build.

No merge to `main`, hosting, deployment or DNS changes have been performed. Keep this branch review-only until the owner approves after visual review and the remaining product/release checks.
