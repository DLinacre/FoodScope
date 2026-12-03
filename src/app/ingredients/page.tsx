import type { Metadata } from 'next';
import { getAllIngredients } from '@foodscope/core';
import { IngredientsDirectoryClient } from '@/components/IngredientsDirectoryClient';

export const metadata: Metadata = {
  title: 'Ingredient Intelligence Library',
  description:
    'Searchable plain-English ingredient reference covering seed oils, refined syrups, modified starches, emulsifiers, sweeteners, and preservatives.',
};

export default function IngredientsPage() {
  const items = getAllIngredients();

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="max-w-3xl">
        <h1 className="text-3xl font-extrabold tracking-tight">Ingredient Intelligence Library</h1>
        <p className="mt-2 text-sm text-[var(--fs-ink-muted)]">
          Plain-English explanations distinguishing chemical hazard, real-world dietary exposure,
          regulatory permission, and personal preference filters (such as seed oil exclusions).
        </p>
      </div>

      <div className="mt-6">
        <IngredientsDirectoryClient items={items} />
      </div>
    </div>
  );
}
