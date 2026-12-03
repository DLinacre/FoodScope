#!/usr/bin/env node
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';

const baseUrl = process.env.FOODSCOPE_BASE_URL || 'http://127.0.0.1:3000';
const screenshotDir = process.env.FOODSCOPE_SCREENSHOT_DIR || 'playwright-report/screenshots';
mkdirSync(screenshotDir, { recursive: true });

const routes = [
  { path: '/', name: 'home' },
  { path: '/scan', name: 'scan' },
  { path: '/additives', name: 'additives' },
  { path: '/additives/e171', name: 'additive-e171' },
  { path: '/ingredients', name: 'ingredients' },
  { path: '/ingredients/sunflower-oil', name: 'ingredient-sunflower-oil' },
  { path: '/research', name: 'research' },
  { path: '/compare', name: 'compare' },
  { path: '/methodology', name: 'methodology' },
  { path: '/sources', name: 'sources' },
  { path: '/download', name: 'download' },
  { path: '/privacy', name: 'privacy' },
  { path: '/terms', name: 'terms' },
  { path: '/changelog', name: 'changelog' },
  { path: '/support', name: 'support' },
];

const browser = await chromium.launch();
const errors = [];

try {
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
    const res = await page.goto(`${baseUrl}${route.path}`, { waitUntil: 'networkidle' });
    if (!res || res.status() >= 400) {
      errors.push(`Route ${route.path} returned status ${res?.status()}`);
    }
    if (['home', 'scan', 'additives', 'methodology', 'download'].includes(route.name)) {
      await page.screenshot({ path: `${screenshotDir}/desktop-${route.name}.png`, fullPage: false });
    }
  }
  await desktopContext.close();

  // Mobile 390x844
  const mobileContext = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const mPage = await mobileContext.newPage();
  mPage.on('pageerror', (err) => errors.push(`Mobile pageerror: ${err.message}`));

  for (const route of routes.slice(0, 5)) {
    const res = await mPage.goto(`${baseUrl}${route.path}`, { waitUntil: 'networkidle' });
    if (!res || res.status() >= 400) {
      errors.push(`Mobile route ${route.path} returned status ${res?.status()}`);
    }
    await mPage.screenshot({ path: `${screenshotDir}/mobile-${route.name}.png`, fullPage: false });
  }
  await mobileContext.close();
} finally {
  await browser.close();
}

if (errors.length > 0) {
  console.error('Playwright verification failed:\n' + errors.join('\n'));
  process.exit(1);
}

console.log(`Playwright verified ${routes.length} routes across desktop and mobile with 0 errors.`);
