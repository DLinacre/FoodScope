#!/usr/bin/env node
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';

const baseUrl = process.env.FOODSCOPE_BASE_URL || 'http://127.0.0.1:3000';
const screenshotDir = process.env.FOODSCOPE_SCREENSHOT_DIR || 'playwright-report/screenshots';
mkdirSync(screenshotDir, { recursive: true });

const routes = [
  { path: '/', name: 'home', captureDesktop: true, captureMobile: true },
  { path: '/scan', name: 'scan', captureDesktop: true, captureMobile: true },
  { path: '/product/3017620422003', name: 'product-nutella', captureDesktop: true, captureMobile: false },
  { path: '/ingredients', name: 'ingredients', captureDesktop: false, captureMobile: false },
  { path: '/ingredients/sunflower-oil', name: 'ingredient-sunflower-oil', captureDesktop: true, captureMobile: false },
  { path: '/additives', name: 'additives', captureDesktop: false, captureMobile: false },
  { path: '/additives/e171', name: 'additive-e171', captureDesktop: true, captureMobile: false },
  { path: '/compare?a=3017620422003&b=5000159461122', name: 'compare', captureDesktop: true, captureMobile: false },
  { path: '/research', name: 'research', captureDesktop: false, captureMobile: false },
  { path: '/methodology', name: 'methodology', captureDesktop: true, captureMobile: false },
  { path: '/sources', name: 'sources', captureDesktop: false, captureMobile: false },
  { path: '/download', name: 'download', captureDesktop: true, captureMobile: false },
  { path: '/privacy', name: 'privacy', captureDesktop: false, captureMobile: false },
  { path: '/terms', name: 'terms', captureDesktop: false, captureMobile: false },
  { path: '/changelog', name: 'changelog', captureDesktop: false, captureMobile: false },
  { path: '/support', name: 'support', captureDesktop: false, captureMobile: false },
];

const browser = await chromium.launch();
const errors = [];

try {
  // Check API health endpoint
  const healthRes = await fetch(`${baseUrl}/api/v1/health`);
  if (!healthRes.ok) {
    errors.push(`Health endpoint returned HTTP ${healthRes.status}`);
  } else {
    const healthJson = await healthRes.json();
    if (healthJson.status !== 'ok') {
      errors.push(`Health endpoint status was ${healthJson.status}`);
    }
  }

  // Desktop 1440x900
  const desktopContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await desktopContext.newPage();
  page.on('pageerror', (err) => errors.push(`Desktop pageerror: ${err.message}`));
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      errors.push(`Desktop console.error (${page.url()}): ${msg.text()}`);
    }
  });

  for (const route of routes) {
    const res = await page.goto(`${baseUrl}${route.path}`, { waitUntil: 'networkidle', timeout: 30000 });
    if (!res || res.status() >= 400) {
      errors.push(`Route ${route.path} returned status ${res?.status()}`);
    }
    if (route.captureDesktop) {
      await page.screenshot({ path: `${screenshotDir}/web-desktop-${route.name}.png`, fullPage: false });
    }
  }
  await desktopContext.close();

  // Mobile 390x844
  const mobileContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const mPage = await mobileContext.newPage();
  mPage.on('pageerror', (err) => errors.push(`Mobile pageerror: ${err.message}`));

  for (const route of routes.filter((r) => r.captureMobile)) {
    const res = await mPage.goto(`${baseUrl}${route.path}`, { waitUntil: 'networkidle', timeout: 30000 });
    if (!res || res.status() >= 400) {
      errors.push(`Mobile route ${route.path} returned status ${res?.status()}`);
    }
    await mPage.screenshot({ path: `${screenshotDir}/web-mobile-${route.name}.png`, fullPage: false });
  }
  await mobileContext.close();
} finally {
  await browser.close();
}

if (errors.length > 0) {
  console.error('Playwright verification failed:\n' + errors.join('\n'));
  process.exit(1);
}

console.log(`Playwright verified ${routes.length} routes + /api/v1/health across desktop and mobile with 0 errors.`);
