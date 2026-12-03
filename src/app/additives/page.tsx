import type { Metadata } from 'next';
import { getAllAdditives } from '@foodscope/core';
import { AdditivesDirectoryClient } from '@/components/AdditivesDirectoryClient';

export const metadata: Metadata = {
  title: 'UK FSA & EFSA Additive Database',
  description:
    'Browse E-numbers with Great Britain FSA authorisation status, Northern Ireland/EU divergence, EFSA Acceptable Daily Intakes, and scientific context.',
};

export default function AdditivesPage() {
  const items = getAllAdditives();

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="max-w-3xl">
        <h1 className="text-3xl font-extrabold tracking-tight">
          Food Additives Database (UK FSA &amp; EFSA)
        </h1>
        <p className="mt-2 text-sm text-[var(--fs-ink-muted)]">
          Grounded in the Great Britain Register of Regulated Food and Feed Products and EFSA
          re-evaluations. Authorisation in GB is always subject to food-category rules and maximum
          permitted levels.
        </p>
      </div>

      <div className="mt-6">
        <AdditivesDirectoryClient items={items} />
      </div>
    </div>
  );
}
