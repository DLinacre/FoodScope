# Changelog

## v0.2.0 — 2026-12-03

### Added & Improved
- **Android In-App Update Checker (`site.lin4cre.foodscope`)**: Automatically checks `DLinacre/FoodScope` GitHub Releases (throttled on startup + periodic WorkManager + manual trigger in Profile), filters for stable signed production APKs (`FoodScope-v*-release.apk`), verifies `SHA256SUMS.txt` checksums, package ID, `versionCode > 2`, and signing certificate, and hands off safely to the Android system installer (`REQUEST_INSTALL_PACKAGES`).
- **Android Production Signing Pipeline**: Upgraded `versionCode` to `2` (`versionName = "0.2.0"`), added `scripts/create-android-keystore.ps1`/`.sh`, and added `apksigner verify` + `aapt2` verification in `.github/workflows/release.yml`.
- **PWA Update Lifecycle**: Upgraded `public/sw.js` to `foodscope-shell-v2` with `no-store` HTML navigation, explicit 503 offline JSON responses for `/api/*`, old-cache purging, and an accessible in-app reload prompt in `ServiceWorkerRegister.tsx`.
- **Canonical Production URL**: Standardized `https://foodscope-linacres-projects.vercel.app` (`NEXT_PUBLIC_SITE_URL`) across Next.js metadata, Open Graph, `sitemap.xml`, `robots.txt`, and Android share text.
- **Continuous Maintenance**: Added `.github/dependabot.yml` (npm, Gradle, GitHub Actions), `.github/workflows/dependabot-automerge.yml`, and `.github/workflows/arena-automerge.yml`.

## v0.1.0 — 2026-12-03

### Added
- Shared `@foodscope/core` canonical scoring engine (`foodscope-score-v1`, UK NPM 2004/2005, NOVA 1–4, UK FSA GB & NI/EU additive register, EFSA OpenFoodTox reference values, 14 UK regulated allergens + PAL, seed/vegetable oil preference tracker, OCR parser, and `parity-fixtures.json`).
- Full Next.js 16 + TypeScript + Tailwind CSS v4 website and installable PWA at repository root with 16 pages and 10 `/api/v1/*` routes.
- Native Kotlin + Jetpack Compose Android app (`site.lin4cre.foodscope`, `minSdk 23`, `targetSdk 36`) with CameraX, bundled ML Kit Barcode Scanning & Text Recognition OCR, Room, DataStore, WorkManager, SAF JSON backup export/import, and Kotlin parity tests.
- GitHub Actions CI & tag release workflows plus Windows 11 PowerShell and POSIX helper scripts.
