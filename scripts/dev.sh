#!/usr/bin/env bash
set -euo pipefail
node scripts/sync-core-assets.mjs
if [ ! -d "node_modules" ]; then
  npm ci
fi
npm run dev
