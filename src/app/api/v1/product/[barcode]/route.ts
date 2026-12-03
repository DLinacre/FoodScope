import { NextRequest, NextResponse } from 'next/server';
import { lookupAndAnalyseProduct } from '@/lib/product-service';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ barcode: string }> },
) {
  const { barcode } = await context.params;
  const includeAlternatives =
    request.nextUrl.searchParams.get('alternatives') !== 'false';

  const result = await lookupAndAnalyseProduct(barcode, { includeAlternatives });

  if (!result.ok) {
    const headers: Record<string, string> = {};
    if (result.retryAfterSeconds) {
      headers['Retry-After'] = String(result.retryAfterSeconds);
    }
    return NextResponse.json(
      {
        error: result.code,
        message: result.message,
        retryAfterSeconds: result.retryAfterSeconds ?? null,
      },
      { status: result.httpStatus, headers },
    );
  }

  return NextResponse.json(
    {
      ...result.report,
      meta: {
        cached: result.cached,
        attribution: 'Open Food Facts (ODbL v1.0 / DbCL v1.0 / CC BY-SA 3.0)',
      },
    },
    {
      headers: {
        'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600',
      },
    },
  );
}
