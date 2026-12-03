# Vercel Production Deployment Guide

- **Project Name**: `foodscope` (`prj_iQ8KF4c5nzJRAudAh5bZxW6NYR0A`)
- **Team ID**: `team_70Ssag5ByTEef55X9odk7rGb`
- **Canonical Production Origin**: `https://foodscope-linacres-projects.vercel.app`
- **Environment Variable**: `NEXT_PUBLIC_SITE_URL=https://foodscope-linacres-projects.vercel.app` (`production`)

## Required Dashboard Settings

1. **Settings → General → Root Directory**: Leave blank / repository root (`.`), **NOT** `web`. `package.json`, `next.config.ts`, and `src/app/` all live at the repository root.
2. **Settings → Build & Development Settings**:
   - Framework Preset: `Next.js`
   - Install Command: `npm ci`
   - Build Command: `npm run build`
   - Output Directory: Next.js default
3. **Settings → Git**: Connect `DLinacre/FoodScope`, production branch `main`, with automatic production & preview deployments enabled.
4. **Settings → Deployment Protection**: Disable Vercel Authentication (`ssoProtection`) on production so logged-out visitors and automated health checks can access `/`, `/scan`, `/api/v1/health`, and `sitemap.xml` publicly.
