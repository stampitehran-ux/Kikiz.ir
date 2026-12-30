# KIKIZ — V8.1 source snapshot

This branch contains the latest source package available in the workspace: **KIKIZ V8.1 Typography Refinement**, based on V8 Creator Redesign.

## Typography
- Persian / Arabic: **Estedad Variable**, installed through `@fontsource-variable/estedad`, SIL Open Font License 1.1.
- English display: EB Garamond.
- English body/UI: Lato.
- Amiri and Peyda are not active fonts.

## Run locally
```bash
npm install
npm run dev
npm run build
```

## Validation status
- Tailwind directives are present in `src/styles.css`.
- Tailwind font-family names are aligned with the actual Estedad family.
- GitHub Actions branch validation is configured to run TypeScript and the production build.
- A successful CI run and browser QA have **not yet been verified**.
- A lockfile is not yet committed; dependency installation is currently non-deterministic and this must be resolved before release.

## Source and release boundary
This is a partial source transfer, not a complete archive import or production release. The source ZIP contains 70 entries; the current branch comparison shows 39 changed paths. The original HTML previews, dashboard prototype, PNG previews, logo PNGs, font binaries, and their original license files have not all been transferred yet. The later V10 Field Notes source archive is not present in the current workspace. Project imagery remains placeholder artwork and must be replaced with KIKIZ-approved images before public launch.

**This branch is for review and repair only. Do not merge or cherry-pick it into `main` until the owner explicitly approves after all build, design, content, security, and browser checks pass.** No hosting, deployment, DNS, or merge to `main` has been performed.

See `docs/16_TYPOGRAPHY_SYSTEM.md` and `docs/17_SOURCE_SNAPSHOT.md`.
