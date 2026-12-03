import { NextResponse } from 'next/server';
import { getAdditiveByCode, getAdditiveBySlug } from '@foodscope/core';

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;
  const additive = getAdditiveBySlug(slug) ?? getAdditiveByCode(slug);
  if (!additive) {
    return NextResponse.json(
      { error: 'not_found', message: `Additive "${slug}" not found in local UK FSA / EFSA register.` },
      { status: 404 },
    );
  }
  return NextResponse.json(additive);
}
