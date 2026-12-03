# Changelog

## v0.1.0 — 2026-12-03

### Added
- Shared `@foodscope/core` canonical scoring engine (`foodscope-score-v1`, UK NPM 2004/2005, NOVA 1–4, UK FSA GB & NI/EU additive register, EFSA OpenFoodTox reference values, 14 UK regulated allergens + PAL, seed/vegetable oil preference tracker, OCR parser, and `parity-fixtures.json`).
- Full Next.js 16 + TypeScript + Tailwind CSS v4 website and installable PWA at repository root with 16 pages (`/`, `/scan`, `/product/[barcode]`, `/ingredients`, `/ingredients/[slug]`, `/additives`, `/additives/[slug]`, `/research`, `/compare`, `/methodology`, `/sources`, `/download`, `/privacy`, `/terms`, `/changelog`, `/support`) and 10 `/api/v1/*` routes.
- Client-side ZXing live/file barcode scanner and Tesseract.js label OCR with editable user correction, local scan history, favourites, Personal Food Profile, and JSON backup import/export.
- Native Kotlin + Jetpack Compose Android app (`site.lin4cre.foodscope`, `minSdk 23`, `targetSdk 36`) with CameraX, bundled ML Kit Barcode Scanning & Text Recognition OCR, Room cache/history/favourites, DataStore profile, WorkManager periodic refresh, SAF JSON backup export/import, and Kotlin parity tests.
- GitHub Actions CI & tag release workflows plus Windows 11 PowerShell and POSIX helper scripts.
