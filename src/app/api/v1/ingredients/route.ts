import { NextRequest, NextResponse } from 'next/server';
import { getAllIngredients, searchIngredients } from '@foodscope/core';

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get('q') ?? '';
  const group = request.nextUrl.searchParams.get('group') ?? 'all';
  const items = q || group !== 'all' ? searchIngredients(q, group) : getAllIngredients();

  return NextResponse.json({
    count: items.length,
    items,
  });
}
