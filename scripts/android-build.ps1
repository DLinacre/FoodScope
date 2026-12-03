$ErrorActionPreference = "Stop"
param(
    [ValidateSet("debug", "release", "all")]
    [string]$Mode = "all"
)

Write-Host "Syncing @foodscope/core assets into Android..." -ForegroundColor Cyan
node scripts/sync-core-assets.mjs

Push-Location android
try {
    $GradleCmd = if (Test-Path "gradlew.bat" -and (Test-Path "gradle/wrapper/gradle-wrapper.jar")) { ".\gradlew.bat" } else { "gradle" }
    Write-Host "Running Android unit parity tests and Lint using $GradleCmd ..." -ForegroundColor Cyan
    & $GradleCmd testDebugUnitTest lintDebug --no-daemon

    if ($Mode -eq "debug" -or $Mode -eq "all") {
        Write-Host "Building Debug APK..." -ForegroundColor Cyan
        & $GradleCmd assembleDebug --no-daemon
    }
    if ($Mode -eq "release" -or $Mode -eq "all") {
        Write-Host "Building Release APK & AAB (unsigned unless FOODSCOPE_KEYSTORE_* env vars are set)..." -ForegroundColor Cyan
        & $GradleCmd assembleRelease bundleRelease --no-daemon
    }
}
finally {
    Pop-Location
}
