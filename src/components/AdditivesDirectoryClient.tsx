'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { AdditiveRecord } from '@foodscope/core';
import { EvidenceBadge } from './EvidenceBadge';

export function AdditivesDirectoryClient({ items }: { items: AdditiveRecord[] }) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');

  const categories = useMemo(
    () => Array.from(new Set(items.map((a) => a.category))).sort(),
    [items],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((a) => {
      if (category !== 'all' && a.category !== category) return false;
      if (!q) return true;
      return (
        a.eNumber.toLowerCase().includes(q) ||
        a.name.toLowerCase().includes(q) ||
        a.commonAliases.some((al) => al.toLowerCase().includes(q)) ||
        a.functionSummary.toLowerCase().includes(q)
      );
    });
  }, [items, query, category]);

  return (
    <div>
      <div className="fs-card p-4">
        <div className="flex flex-col gap-3 md:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fs-ink-muted)]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search E-number (e.g. E102, E250, E960) or name..."
              aria-label="Search additives"
              className="w-full rounded-xl border border-[var(--fs-border)] bg-[var(--fs-surface-2)] py-2.5 pl-9 pr-4 text-sm fs-focus"
            />
          </div>

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-label="Filter by additive functional class"
            className="rounded-xl border border-[var(--fs-border)] bg-[var(--fs-surface-2)] px-3 py-2.5 text-sm fs-focus"
          >
            <option value="all">All additive classes</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat.replace(/_/g, ' ')}
              </option>
            ))}
          </select>
        </div>
      </div>

      <p className="mt-4 text-xs text-[var(--fs-ink-muted)]">
        Showing {filtered.length} of {items.length} UK FSA &amp; EFSA additive entries.
      </p>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {filtered.map((a) => (
          <Link
            key={a.slug}
            href={`/additives/${a.slug}`}
            className="fs-card flex flex-col justify-between p-5 hover:border-[var(--fs-accent)]"
          >
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-md bg-[var(--fs-accent-soft)] px-2.5 py-0.5 font-mono text-xs font-bold text-[var(--fs-accent)]">
                  {a.eNumber}
                </span>
                <EvidenceBadge level={a.evidenceClassification} />
              </div>
              <h2 className="mt-2.5 text-lg font-bold">{a.name}</h2>
              <p className="mt-1 text-xs capitalize text-[var(--fs-ink-muted)]">
                Class: {a.category.replace(/_/g, ' ')} · GB: {a.gbStatus}
              </p>
              <p className="mt-2 text-sm text-[var(--fs-ink-muted)] line-clamp-2">
                {a.scientificSummary}
              </p>
            </div>
            <div className="mt-4 flex items-center justify-between text-xs">
              <span className="text-[var(--fs-ink-muted)]">EFSA: {a.efsaAdiLabel}</span>
              <span className="font-semibold text-[var(--fs-accent)]">Details →</span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
