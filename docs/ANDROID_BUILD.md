# FoodScope Native Android Build Guide (`site.lin4cre.foodscope`)

## Overview

The `/android` directory contains the native Kotlin + Jetpack Compose + Material 3 Android app:

- **Application ID**: `site.lin4cre.foodscope`
- **Version**: `0.1.0` (`versionCode = 1`)
- **SDK Targets**: `minSdk 23` (Android 6.0+), `targetSdk 36`, `compileSdk 36`
- **Toolchain**: AGP `8.7.3`, Kotlin `2.0.21`, KSP `2.0.21-1.0.28`, Gradle `8.11.1`, JDK `17`
- **On-Device ML**: CameraX (`1.4.1`) + bundled Google ML Kit Barcode Scanning (`17.3.0`) & Text Recognition OCR (`16.0.1`) — zero Play Services dynamic model download wait and zero cloud image uploads
- **Local Storage**: Room (`cached_products`, `scan_history` max 50, `favourites`), Jetpack DataStore (`PersonalFoodProfile`, theme), WorkManager (`CacheRefreshWorker`), SAF JSON export/import (`schemaVersion: "1.0.0"`)

## Building on Windows 11 (PowerShell)

Prerequisites:
- JDK 17 (Temurin or Android Studio JBR)
- Android SDK Platform 36 & Build-Tools 35.0.0
- Gradle 8.11.1 on `PATH` (or Android Studio)
- Node.js 20+ (for `scripts/sync-core-assets.mjs`)

```powershell
# Sync core JSON methodology/datasets & build Debug + Release APKs/AAB
.\scripts\android-build.ps1 -Mode all
```

## Building on Linux / macOS

```bash
./scripts/android-build.sh
```

## Signing Disclosure

No signing keystore or passwords are stored in this repository. Without the following environment variables, `assembleRelease` and `bundleRelease` produce **unsigned** release artifacts (and `assembleDebug` produces a debug-signed APK suitable for direct sideloading/testing):

- `FOODSCOPE_KEYSTORE_PATH`
- `FOODSCOPE_KEYSTORE_PASSWORD`
- `FOODSCOPE_KEY_ALIAS`
- `FOODSCOPE_KEY_PASSWORD`
