# FoodScope Native Android Build, Signing & Updates (`site.lin4cre.foodscope`)

## Overview

- **Application ID**: `site.lin4cre.foodscope` (Debug test builds use `site.lin4cre.foodscope.debug`)
- **Current Version**: `0.2.0` (`versionCode = 2`)
- **SDK Targets**: `minSdk 23` (Android 6.0+), `targetSdk 36`, `compileSdk 36`
- **Toolchain**: AGP `8.7.3`, Kotlin `2.0.21`, KSP `2.0.21-1.0.28`, Gradle `8.11.1`, JDK `17`
- **On-Device ML**: CameraX (`1.4.1`) + bundled Google ML Kit Barcode Scanning (`17.3.0`) & Text Recognition OCR (`16.0.1`)
- **Local Storage**: Room (`cached_products`, `scan_history` max 50, `favourites`), Jetpack DataStore (`PersonalFoodProfile`, theme, update metadata), WorkManager (`CacheRefreshWorker`, `UpdateCheckWorker`), SAF JSON backup (`schemaVersion: "1.0.0"`)

## Building Locally

### Windows 11 (PowerShell)

```powershell
.\scripts\android-build.ps1 -Mode all
```

### Linux / macOS

```bash
./scripts/android-build.sh
```

## Production Keystore Setup (One-Time Owner Action)

Never generate a permanent signing key on an ephemeral CI runner and never commit a `.jks` keystore to Git. Run once on a trusted owner machine:

```powershell
.\scripts\create-android-keystore.ps1
```

Back up the generated `.jks` keystore safely offline, then add these 4 secrets in **GitHub Repository → Settings → Secrets and variables → Actions**:
- `FOODSCOPE_KEYSTORE_BASE64`
- `FOODSCOPE_KEYSTORE_PASSWORD`
- `FOODSCOPE_KEY_ALIAS`
- `FOODSCOPE_KEY_PASSWORD`

When configured, `.github/workflows/release.yml` signs both `FoodScope-v*-release.apk` and `FoodScope-v*-release.aab` and verifies the APK signature using `apksigner verify --verbose --print-certs`. Without those secrets, CI produces `app-release-unsigned.apk` and `app-release-unsigned.aab` alongside `FoodScope-v*-debug.apk`.

## In-App GitHub Releases Updater

FoodScope Android includes a built-in update checker (`GitHubUpdateChecker.kt`) targeting `DLinacre/FoodScope` GitHub Releases:
- Automatically checks once per 12h at startup + daily via WorkManager, plus manual **Check for Updates** in **Profile**.
- Accepts only published, non-draft, non-prerelease releases containing a signed production APK (`FoodScope-v*-release.apk`) and matching `SHA256SUMS.txt` checksum. Rejects `.debug` and `unsigned` APKs.
- Verifies SHA-256 hash, `site.lin4cre.foodscope` package ID, higher `versionCode`, and matching signing certificate before invoking Android's system package installer (`REQUEST_INSTALL_PACKAGES`).
- **Debug vs Production**: Because debug builds use `.debug`, installing the first signed production release creates a separate app entry; export your JSON backup first to preserve history and preferences. Standard sideloaded Android apps cannot install silently without system-installer approval; if distributed on Google Play later, Play In-App Updates would be used instead.
