$ErrorActionPreference = "Stop"
Write-Host "1/5 Syncing @foodscope/core assets..." -ForegroundColor Cyan
node scripts/sync-core-assets.mjs

Write-Host "2/5 Running ESLint..." -ForegroundColor Cyan
npm run lint

Write-Host "3/5 Running TypeScript typecheck..." -ForegroundColor Cyan
npm run typecheck

Write-Host "4/5 Running Vitest suite..." -ForegroundColor Cyan
npm test

Write-Host "5/5 Building production Next.js app..." -ForegroundColor Cyan
npm run build

Write-Host "All web & core verification checks passed." -ForegroundColor Green
