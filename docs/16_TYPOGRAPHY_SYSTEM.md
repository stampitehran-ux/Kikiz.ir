# Typography System — Human-made Field Notes

## Current stack
- Persian / Arabic: **Estedad Variable**, bundled locally through `@fontsource-variable/estedad` under SIL Open Font License 1.1.
- English primary / display: **Lato** for strong, clean display and readable UI.
- English editorial accent: **EB Garamond Italic** for selected emphasis words, used sparingly to introduce contrast.
- Utility metadata: system `Courier New` stack; no runtime Google Fonts dependency.
- Amiri and Peyda are not active fonts.

## Usage
Persian body and headings use Estedad Variable with controlled weight and natural line-height. Lato carries the main English hierarchy. EB Garamond italic is an accent, not the primary English typeface. Avoid applying one script's font to the other script by inheritance.

## QA
Visual review remains necessary on actual Persian copy across desktop and mobile. Confirm shaping, mixed RTL/LTR punctuation, line breaks, numeral forms, font loading and layout shift on target browsers.


## Page application
- Estedad Variable is reserved for Persian / Arabic copy. Set direction explicitly for mixed-script content rather than relying on inherited direction.
- Lato carries the English display hierarchy and UI. EB Garamond Italic is reserved for a few editorial emphasis words, not whole paragraphs.
- Avoid letter-spacing compression on Persian text and allow generous line-height for readability.
- Review actual copy on Android Chrome and iOS Safari before approving final typography; automated font-loaded checks cannot replace visual sign-off.
