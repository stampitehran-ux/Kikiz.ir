# KIKIZ Typography System — Peyda

## Selection
- Persian display, body and interface: **Peyda**, contemporary geometric sans.
- Temporary Persian fallback: Noto Arabic UI until licensed Peyda webfont files are supplied.
- English display: EB Garamond.
- English body and UI: Lato.

## Implementation
- Active CSS no longer references Amiri.
- Persian selectors request Peyda first.
- Add licensed Peyda WOFF2 files under `public/assets/fonts/` and define the matching `@font-face` rules once supplied.
- Use only the weights required by the design.
- Test Persian shaping, numerals, mixed-script punctuation, RTL, Android and iOS before release.

## Licensing
Peyda is commercial. Its binaries are not included because a web embedding license has not been supplied. Do not deploy font files without the appropriate license.

This is a V8.1 typography refinement, not the later V10 Field Notes source.
