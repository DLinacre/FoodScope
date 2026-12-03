import { NextResponse } from 'next/server';
import { getScoringMethodology, getSourcesManifest } from '@foodscope/core';
import { APP_VERSION } from '@/lib/site-config';

export async function GET() {
  const methodology = getScoringMethodology();
  const sources = getSourcesManifest();

  return NextResponse.json({
    status: 'ok',
    service: 'LIN4CRE FoodScope API',
    version: APP_VERSION,
    methodologyVersion: methodology.methodologyVersion,
    sourcesCount: sources.sources.length,
    timestamp: new Date().toISOString(),
  });
}
