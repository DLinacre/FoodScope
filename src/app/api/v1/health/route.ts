import { NextResponse } from 'next/server';
import { getScoringMethodology, getSourcesManifest } from '@foodscope/core';

export async function GET() {
  const methodology = getScoringMethodology();
  const sources = getSourcesManifest();

  return NextResponse.json({
    status: 'ok',
    service: 'LIN4CRE FoodScope API',
    version: '0.1.0',
    methodologyVersion: methodology.methodologyVersion,
    sourcesCount: sources.sources.length,
    timestamp: new Date().toISOString(),
  });
}
