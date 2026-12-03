$ErrorActionPreference = "Stop"
Write-Host "Syncing @foodscope/core assets to Android..." -ForegroundColor Cyan
node scripts/sync-core-assets.mjs

if (-not (Test-Path "node_modules")) {
    Write-Host "Installing npm dependencies..." -ForegroundColor Cyan
    npm ci
}

Write-Host "Starting FoodScope Next.js dev server on http://localhost:3000 ..." -ForegroundColor Green
npm run dev
