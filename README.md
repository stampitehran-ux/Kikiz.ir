# KIKIZ — latest available source snapshot

This branch records the latest KIKIZ source package available in the current workspace: **V8.1 Typography Refinement**, based on V8 Creator Redesign.

## Status
- Source snapshot, not a production-ready release.
- The later V10 Field Notes source archive is not present in the current workspace.
- Selected Persian typeface: **Peyda**. Licensed webfont binaries have not been supplied and are intentionally not bundled.
- Amiri has been removed from active typography rules. The stylesheet requests Peyda first and retains Noto Arabic UI as a temporary fallback.

## Run locally
```bash
npm install
npm run dev
npm run build
```

See `docs/16_TYPOGRAPHY_SYSTEM.md` and `docs/17_SOURCE_SNAPSHOT.md`.
