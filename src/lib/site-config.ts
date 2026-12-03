export const APP_VERSION = '0.2.0';

export const CANONICAL_PRODUCTION_URL = 'https://foodscope-linacres-projects.vercel.app';

export function getSiteUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!configured) return CANONICAL_PRODUCTION_URL;
  return configured.replace(/\/+$/, '');
}
