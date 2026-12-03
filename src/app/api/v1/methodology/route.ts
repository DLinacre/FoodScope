import { NextResponse } from 'next/server';
import { getScoringMethodology } from '@foodscope/core';

export async function GET() {
  return NextResponse.json(getScoringMethodology());
}
