import type { MetadataRoute } from 'next';
import { getAllAdditives, getAllIngredients } from '@foodscope/core';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://foodscope-nine.vercel.app';

export default function sitemap(): MetadataRoute.Sitemap {
  const staticRoutes = [
    '',
    '/scan',
    '/ingredients',
    '/additives',
    '/research',
    '/compare',
    '/methodology',
    '/sources',
    '/download',
    '/privacy',
    '/terms',
    '/changelog',
    '/support',
  ].map((route) => ({
    url: `${SITE_URL}${route}`,
    lastModified: new Date('2026-12-03'),
    changeFrequency: 'weekly' as const,
    priority: route === '' ? 1.0 : 0.8,
  }));

  const ingredientRoutes = getAllIngredients().map((i) => ({
    url: `${SITE_URL}/ingredients/${i.slug}`,
    lastModified: new Date(i.lastReviewed),
    changeFrequency: 'monthly' as const,
    priority: 0.7,
  }));

  const additiveRoutes = getAllAdditives().map((a) => ({
    url: `${SITE_URL}/additives/${a.slug}`,
    lastModified: new Date(a.lastReviewed),
    changeFrequency: 'monthly' as const,
    priority: 0.7,
  }));

  return [...staticRoutes, ...ingredientRoutes, ...additiveRoutes];
}
