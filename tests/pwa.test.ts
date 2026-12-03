import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { APP_VERSION, CANONICAL_PRODUCTION_URL, getSiteUrl } from '@/lib/site-config';

describe('Production Site Config & PWA Service Worker', () => {
  it('uses canonical production origin without stale preview fallback', () => {
    expect(CANONICAL_PRODUCTION_URL).toBe('https://foodscope-linacres-projects.vercel.app');
    expect(getSiteUrl()).toBe('https://foodscope-linacres-projects.vercel.app');
    expect(APP_VERSION).toBe('0.2.0');
  });

  it('service worker versions caches, purges old caches, supports SKIP_WAITING, and never caches /api/', () => {
    const sw = readFileSync(resolve(process.cwd(), 'public/sw.js'), 'utf8');
    expect(sw).toContain("const CACHE_PREFIX = 'foodscope-shell-';");
    expect(sw).toContain("const SW_VERSION = '2';");
    expect(sw).toContain("event.data.type === 'SKIP_WAITING'");
    expect(sw).toContain('self.clients.claim()');
    expect(sw).toContain("if (url.pathname.startsWith('/api/'))");
    expect(sw).toContain("cache: 'no-store'");
  });
});
