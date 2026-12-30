# KIKIZ Typography System — V8.1.1

## Decision
- Persian / Arabic script: Estedad Variable, self-hosted through npm package `@fontsource-variable/estedad`.
- English display: EB Garamond.
- English body and UI: Lato.
- Amiri and Peyda are not used in the active design.

## Why Estedad
Estedad is an Arabic–Latin sans-serif family with nine standard weights and a variable weight axis. Its upstream project describes it as compact, smooth, low-contrast, and optimized for screen and web use. It is distributed under the SIL Open Font License 1.1, so it can be bundled and self-hosted in this commercial website while retaining the license and notices.

## Usage
Persian body: 400; supporting emphasis: 500–600; headings: 700–800; selected display emphasis: 900. English body/UI remains Lato; English editorial display remains EB Garamond.

## Delivery
The Estedad webfont is installed from npm and bundled locally by Vite. It does not depend on Google Fonts or a runtime third-party font CDN. Keep the upstream OFL notice when redistributing font files.

## QA
Visual review is still required on actual Persian copy at desktop and mobile sizes. Check numeral forms, punctuation, mixed RTL/LTR text, line breaks, font loading, and CLS after building.
