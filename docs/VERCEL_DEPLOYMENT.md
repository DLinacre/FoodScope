# Vercel Production Deployment Guide

- **Project Name**: `foodscope` (`prj_ejMNMGraEbSAAzmOJyxuNmcaWQHj`)
- **Team**: `Linacre's projects` (`team_70Ssag5ByTEef55X9odk7rGb`)
- **Dashboard URL**: `https://vercel.com/linacres-projects/foodscope`
- **Canonical Production URL**: `https://foodscope-linacres-projects.vercel.app`
- **Additional Assigned Vercel Aliases**: `https://foodscope-two.vercel.app`, `https://foodscope-nine.vercel.app`
- **Environment Variable**: `NEXT_PUBLIC_SITE_URL=https://foodscope-linacres-projects.vercel.app` (`production`, `preview`, `development`)

## Configured Build & Git Settings

- **GitHub Repository**: `DLinacre/FoodScope` (Production Branch: `main`)
- **Root Directory**: Repository root (`null` / blank — `package.json`, `next.config.ts`, `src/app/`, `public/`, and `packages/core/` live at repository root)
- **Framework Preset**: `Next.js`
- **Install Command**: `npm ci`
- **Build Command**: `npm run build`
- **Output Directory**: Next.js default
- **Deployment Protection (`ssoProtection`)**: Disabled (`null`) for public logged-out visitor access across `/`, `/scan`, `/product/[barcode]`, `/ingredients`, `/additives`, `/compare`, `/methodology`, `/research`, `/download`, `/api/v1/health`, `/sitemap.xml`, and `/robots.txt`
- **Automatic Deployments (`gitProviderOptions.createDeployments: "enabled"`)**:
  - Merges into `main` automatically build and promote to production.
  - Development branches and pull requests automatically generate Vercel preview deployments.
