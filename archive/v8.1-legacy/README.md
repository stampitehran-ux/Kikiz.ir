# V8.1 legacy archive notes

This directory contains historical material from the uploaded KIKIZ V8.1 archive. It is not the active website implementation.

## Deliberately not copied into the active app

- The original `preview.html` and `typography-review.html` use the rejected Amiri Persian typeface and include obsolete design/content, remote demonstration GIFs, and old project claims. They should not be used as current previews.
- The original dashboard HTML is a localStorage-only mockup, not a connected CMS. It includes stale content and an old canonical domain.
- The original font binaries include Amiri and Noto Sans Arabic UI; they are not part of the selected type system.
- The original logo PNGs and old preview screenshots are not active assets.

## Active typography

- Persian/Arabic: Estedad Variable (self-hosted through the app dependency).
- English display: EB Garamond.
- English body/UI: Lato.

## Source provenance

The available V8.1 ZIP is an older V8-based source snapshot, not the later V10 Field Notes source. The active branch contains a curated, adapted subset plus project documentation; it is **not** a byte-for-byte import of the ZIP. The latest V10 Field Notes archive was not present in the current working files and therefore has not been uploaded.

Before production, install dependencies, run a clean build, and complete browser, responsive, accessibility, and security QA.