import { NextRequest, NextResponse } from 'next/server';
import { getAllAdditives, searchAdditives } from '@foodscope/core';

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get('q') ?? '';
  const category = request.nextUrl.searchParams.get('category') ?? 'all';
  const items = q || category !== 'all' ? searchAdditives(q, category) : getAllAdditives();

  return NextResponse.json({
    count: items.length,
    items,
  });
}
