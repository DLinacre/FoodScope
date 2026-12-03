#!/usr/bin/env bash
set -euo pipefail
node scripts/sync-core-assets.mjs
npm run lint
npm run typecheck
npm test
npm run build
