import { NextResponse } from 'next/server';
import { getIngredientBySlug } from '@foodscope/core';

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  const { slug } = await context.params;
  const ingredient = getIngredientBySlug(slug);
  if (!ingredient) {
    return NextResponse.json(
      { error: 'not_found', message: `Ingredient "${slug}" not found.` },
      { status: 404 },
    );
  }
  return NextResponse.json(ingredient);
}
