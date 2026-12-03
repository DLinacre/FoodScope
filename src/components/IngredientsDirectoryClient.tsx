'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { IngredientIntelligenceRecord } from '@foodscope/core';
import { EvidenceBadge } from './EvidenceBadge';

export function IngredientsDirectoryClient({
  items,
}: {
  items: IngredientIntelligenceRecord[];
}) {
  const [query, setQuery] = useState('');
  const [groupFilter, setGroupFilter] = useState('all');
  const [seedOilsOnly, setSeedOilsOnly] = useState(false);

  const groups = useMemo(
    () => Array.from(new Set(items.map((i) => i.group))).sort(),
    [items],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (groupFilter !== 'all' && item.group !== groupFilter) return false;
      if (seedOilsOnly && !item.isSeedOil) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.scientificName.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q) ||
        (item.eNumber?.toLowerCase().includes(q) ?? false) ||
        item.commonAliases.some((a) => a.toLowerCase().includes(q)) ||
        item.plainEnglish.toLowerCase().includes(q)
      );
    });
  }, [items, query, groupFilter, seedOilsOnly]);

  return (
    <div>
      <div className="fs-card p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fs-ink-muted)]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by ingredient name, alias, E-number, or scientific name..."
              aria-label="Search ingredients"
              className="w-full rounded-xl border border-[var(--fs-border)] bg-[var(--fs-surface-2)] py-2.5 pl-9 pr-4 text-sm fs-focus"
            />
          </div>

          <select
            value={groupFilter}
            onChange={(e) => setGroupFilter(e.target.value)}
            aria-label="Filter by ingredient group"
            className="rounded-xl border border-[var(--fs-border)] bg-[var(--fs-surface-2)] px-3 py-2.5 text-sm fs-focus"
          >
            <option value="all">All ingredient groups</option>
            {groups.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>

          <label className="flex items-center gap-2 text-xs font-medium">
            <input
              type="checkbox"
              checked={seedOilsOnly}
              onChange={(e) => setSeedOilsOnly(e.target.checked)}
            />
            <span>Seed oils only</span>
          </label>
        </div>
      </div>

      <p className="mt-4 text-xs text-[var(--fs-ink-muted)]">
        Showing {filtered.length} of {items.length} curated ingredient monographs.
      </p>

      <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filtered.map((item) => (
          <Link
            key={item.slug}
            href={`/ingredients/${item.slug}`}
            className="fs-card flex flex-col justify-between p-5 hover:border-[var(--fs-accent)]"
          >
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[var(--fs-accent)]">{item.group}</span>
                <EvidenceBadge level={item.evidenceQuality} />
              </div>
              <h2 className="mt-2 text-lg font-bold">{item.name}</h2>
              <p className="text-xs italic text-[var(--fs-ink-muted)]">{item.scientificName}</p>
              <p className="mt-2 text-sm text-[var(--fs-ink-muted)] line-clamp-3">
                {item.plainEnglish}
              </p>
            </div>
            <div className="mt-4 flex items-center justify-between text-xs">
              <span className="text-[var(--fs-ink-muted)]">
                {item.eNumber ? `Ref: ${item.eNumber}` : item.isSeedOil ? 'Seed oil' : 'Food ingredient'}
              </span>
              <span className="font-semibold text-[var(--fs-accent)]">Read monograph →</span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
