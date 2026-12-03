import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';
import { GET as getHealth } from '@/app/api/v1/health/route';
import { GET as getMethodology } from '@/app/api/v1/methodology/route';
import { GET as getSources } from '@/app/api/v1/sources/route';
import { GET as getIngredient } from '@/app/api/v1/ingredients/[slug]/route';
import { GET as getAdditive } from '@/app/api/v1/additives/[slug]/route';
import { GET as getProduct } from '@/app/api/v1/product/[barcode]/route';
import { GET as getSearch } from '@/app/api/v1/search/route';
import { POST as postAnalyse } from '@/app/api/v1/analyse/route';

describe('FoodScope API v1 Routes', () => {
  it('GET /api/v1/health returns ok and methodology version', async () => {
    const res = await getHealth();
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.status).toBe('ok');
    expect(json.methodologyVersion).toBe('1.0.0');
  });

  it('GET /api/v1/methodology returns canonical scoring JSON', async () => {
    const res = await getMethodology();
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.methodologyId).toBe('foodscope-score-v1');
    expect(json.ukAllergens).toHaveLength(14);
  });

  it('GET /api/v1/sources returns data provenance manifest', async () => {
    const res = await getSources();
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.manifest.sources.length).toBeGreaterThanOrEqual(5);
  });

  it('GET /api/v1/ingredients/[slug] returns real ingredient and 404 for unknown', async () => {
    const okRes = await getIngredient(new Request('http://localhost/api/v1/ingredients/sunflower-oil'), {
      params: Promise.resolve({ slug: 'sunflower-oil' }),
    });
    expect(okRes.status).toBe(200);
    const okJson = await okRes.json();
    expect(okJson.isSeedOil).toBe(true);

    const missRes = await getIngredient(new Request('http://localhost/api/v1/ingredients/unknown'), {
      params: Promise.resolve({ slug: 'unknown' }),
    });
    expect(missRes.status).toBe(404);
  });

  it('GET /api/v1/additives/[slug] returns real UK FSA / EFSA additive and 404 for unknown', async () => {
    const okRes = await getAdditive(new Request('http://localhost/api/v1/additives/e171'), {
      params: Promise.resolve({ slug: 'e171' }),
    });
    expect(okRes.status).toBe(200);
    const okJson = await okRes.json();
    expect(okJson.eNumber).toBe('E171');
    expect(okJson.niEuStatus).toContain('Withdrawn');

    const missRes = await getAdditive(new Request('http://localhost/api/v1/additives/e9999'), {
      params: Promise.resolve({ slug: 'e9999' }),
    });
    expect(missRes.status).toBe(404);
  });

  it('GET /api/v1/product/[barcode] rejects malformed barcodes with 400', async () => {
    const req = new NextRequest('http://localhost/api/v1/product/bad-code');
    const res = await getProduct(req, { params: Promise.resolve({ barcode: 'bad-code' }) });
    expect(res.status).toBe(400);
  });

  it('GET /api/v1/search rejects short query with 400', async () => {
    const req = new NextRequest('http://localhost/api/v1/search?q=a');
    const res = await getSearch(req);
    expect(res.status).toBe(400);
  });

  it('POST /api/v1/analyse handles full nutrition + ingredients and rejects empty payloads', async () => {
    const badReq = new NextRequest('http://localhost/api/v1/analyse', {
      method: 'POST',
      body: JSON.stringify({}),
    });
    const badRes = await postAnalyse(badReq);
    expect(badRes.status).toBe(400);

    const goodReq = new NextRequest('http://localhost/api/v1/analyse', {
      method: 'POST',
      body: JSON.stringify({
        productName: 'Test Porridge',
        ingredientsText: 'Wholegrain oats (100%)',
        nutriments: {
          energyKcal: 370,
          saturatedFatG: 1.3,
          sugarsG: 1.1,
          saltG: 0.01,
          proteinsG: 12.0,
          fiberG: 9.0,
        },
      }),
    });
    const goodRes = await postAnalyse(goodReq);
    expect(goodRes.status).toBe(200);
    const json = await goodRes.json();
    expect(json.analysis.calculable).toBe(true);
    expect(json.analysis.overallScore).toBeGreaterThanOrEqual(80);
  });
});
