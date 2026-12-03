#!/usr/bin/env bash
set -euo pipefail
node scripts/sync-core-assets.mjs
cd android
GRADLE_CMD="gradle"
if [ -x "./gradlew" ] && [ -f "gradle/wrapper/gradle-wrapper.jar" ]; then
  GRADLE_CMD="./gradlew"
fi
"$GRADLE_CMD" testDebugUnitTest lintDebug assembleDebug assembleRelease bundleRelease --no-daemon
