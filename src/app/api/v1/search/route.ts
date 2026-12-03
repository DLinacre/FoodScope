import { NextRequest, NextResponse } from 'next/server';
import { defaultOffClient, evaluateProduct } from '@foodscope/core';

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const query = (sp.get('q') ?? '').trim();
  const ukOnly = sp.get('ukOnly') !== 'false';
  const pageSize = Math.min(24, Math.max(1, Number.parseInt(sp.get('pageSize') ?? '12', 10) || 12));
  const novaFilter = sp.get('nova');
  const maxSugars = sp.get('maxSugars') ? Number.parseFloat(sp.get('maxSugars')!) : null;
  const maxSalt = sp.get('maxSalt') ? Number.parseFloat(sp.get('maxSalt')!) : null;
  const minScore = sp.get('minScore') ? Number.parseFloat(sp.get('minScore')!) : null;

  if (query.length < 2) {
    return NextResponse.json(
      { error: 'invalid_input', message: 'Query parameter "q" must be at least 2 characters.' },
      { status: 400 },
    );
  }

  const res = await defaultOffClient.searchProducts({
    query,
    pageSize,
    countryTag: ukOnly ? 'en:united-kingdom' : null,
  });

  if (!res.ok) {
    const status = res.status === 'rate_limited' ? 429 : res.status === 'invalid_input' ? 400 : 503;
    return NextResponse.json(
      {
        error: res.status,
        message: res.message,
        retryAfterSeconds: res.retryAfterSeconds ?? null,
      },
      {
        status,
        headers: res.retryAfterSeconds ? { 'Retry-After': String(res.retryAfterSeconds) } : undefined,
      },
    );
  }

  const enriched = res.products
    .map((product) => ({
      product,
      analysis: evaluateProduct(product),
    }))
    .filter(({ product, analysis }) => {
      if (novaFilter && novaFilter !== 'all') {
        const expectedNova = Number.parseInt(novaFilter, 10);
        if (analysis.nova.group !== expectedNova) return false;
      }
      if (maxSugars !== null && Number.isFinite(maxSugars)) {
        if (product.nutriments.sugarsG === null || product.nutriments.sugarsG > maxSugars) return false;
      }
      if (maxSalt !== null && Number.isFinite(maxSalt)) {
        if (product.nutriments.saltG === null || product.nutriments.saltG > maxSalt) return false;
      }
      if (minScore !== null && Number.isFinite(minScore)) {
        if (analysis.overallScore === null || analysis.overallScore < minScore) return false;
      }
      return true;
    });

  return NextResponse.json({
    query,
    ukOnly,
    totalCount: res.totalCount,
    returnedCount: enriched.length,
    cached: res.cached,
    items: enriched,
  });
}
