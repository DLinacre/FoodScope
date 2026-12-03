'use client';

import Link from 'next/link';
import { FormEvent, Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { GitCompare } from 'lucide-react';
import { ProductAnalysisReport } from '@foodscope/core';
import { getScanHistory, ScanHistoryItem } from '@/lib/local-store';

function CompareContent() {
  const searchParams = useSearchParams();
  const [barcodeA, setBarcodeA] = useState(searchParams.get('a') ?? '');
  const [barcodeB, setBarcodeB] = useState(searchParams.get('b') ?? '');
  const [reportA, setReportA] = useState<ProductAnalysisReport | null>(null);
  const [reportB, setReportB] = useState<ProductAnalysisReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<ScanHistoryItem[]>([]);

  const fetchPair = async (a: string, b: string) => {
    const cleanA = a.trim();
    const cleanB = b.trim();
    if (!/^\d{8,14}$/.test(cleanA) || !/^\d{8,14}$/.test(cleanB)) {
      setError('Enter two valid 8 to 14 digit barcodes to compare.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [resA, resB] = await Promise.all([
        fetch(`/api/v1/product/${encodeURIComponent(cleanA)}?alternatives=false`),
        fetch(`/api/v1/product/${encodeURIComponent(cleanB)}?alternatives=false`),
      ]);
      const [jsonA, jsonB] = await Promise.all([resA.json(), resB.json()]);
      if (!resA.ok) {
        setError(`Product A (${cleanA}): ${jsonA.message ?? 'Not found'}`);
        setLoading(false);
        return;
      }
      if (!resB.ok) {
        setError(`Product B (${cleanB}): ${jsonB.message ?? 'Not found'}`);
        setLoading(false);
        return;
      }
      setReportA(jsonA);
      setReportB(jsonB);
    } catch {
      setError('Failed to fetch product records for comparison.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const id = window.setTimeout(() => {
      setHistory(getScanHistory());
      const a = searchParams.get('a');
      const b = searchParams.get('b');
      if (a && b) {
        void fetchPair(a, b);
      }
    }, 0);
    return () => window.clearTimeout(id);
  }, [searchParams]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    fetchPair(barcodeA, barcodeB);
  };

  const rows =
    reportA && reportB
      ? [
          {
            label: 'FoodScope Score',
            a: reportA.analysis.calculable ? `${reportA.analysis.overallScore}/100` : 'Insufficient data',
            b: reportB.analysis.calculable ? `${reportB.analysis.overallScore}/100` : 'Insufficient data',
          },
          {
            label: 'Data Completeness',
            a: reportA.analysis.dataCompleteness.replace(/_/g, ' '),
            b: reportB.analysis.dataCompleteness.replace(/_/g, ' '),
          },
          {
            label: 'NOVA Processing',
            a: reportA.analysis.nova.group ? `Group ${reportA.analysis.nova.group}` : 'Unavailable',
            b: reportB.analysis.nova.group ? `Group ${reportB.analysis.nova.group}` : 'Unavailable',
          },
          {
            label: 'UK NPM Net Score',
            a: reportA.analysis.npm.calculable ? String(reportA.analysis.npm.netScore) : 'Insufficient data',
            b: reportB.analysis.npm.calculable ? String(reportB.analysis.npm.netScore) : 'Insufficient data',
          },
          {
            label: 'Energy (per 100g)',
            a: reportA.product.nutriments.energyKcal !== null ? `${Math.round(reportA.product.nutriments.energyKcal)} kcal` : 'No data',
            b: reportB.product.nutriments.energyKcal !== null ? `${Math.round(reportB.product.nutriments.energyKcal)} kcal` : 'No data',
          },
          {
            label: 'Sugars (per 100g)',
            a: reportA.product.nutriments.sugarsG !== null ? `${reportA.product.nutriments.sugarsG.toFixed(1)} g` : 'No data',
            b: reportB.product.nutriments.sugarsG !== null ? `${reportB.product.nutriments.sugarsG.toFixed(1)} g` : 'No data',
          },
          {
            label: 'Saturated Fat (per 100g)',
            a: reportA.product.nutriments.saturatedFatG !== null ? `${reportA.product.nutriments.saturatedFatG.toFixed(1)} g` : 'No data',
            b: reportB.product.nutriments.saturatedFatG !== null ? `${reportB.product.nutriments.saturatedFatG.toFixed(1)} g` : 'No data',
          },
          {
            label: 'Salt (per 100g)',
            a: reportA.product.nutriments.saltG !== null ? `${reportA.product.nutriments.saltG.toFixed(2)} g` : 'No data',
            b: reportB.product.nutriments.saltG !== null ? `${reportB.product.nutriments.saltG.toFixed(2)} g` : 'No data',
          },
          {
            label: 'Fibre (per 100g)',
            a: reportA.product.nutriments.fiberG !== null ? `${reportA.product.nutriments.fiberG.toFixed(1)} g` : 'Not declared',
            b: reportB.product.nutriments.fiberG !== null ? `${reportB.product.nutriments.fiberG.toFixed(1)} g` : 'Not declared',
          },
          {
            label: 'Protein (per 100g)',
            a: reportA.product.nutriments.proteinsG !== null ? `${reportA.product.nutriments.proteinsG.toFixed(1)} g` : 'No data',
            b: reportB.product.nutriments.proteinsG !== null ? `${reportB.product.nutriments.proteinsG.toFixed(1)} g` : 'No data',
          },
          {
            label: 'Detected Additives',
            a: reportA.analysis.additives.map((x) => x.code).join(', ') || 'None declared',
            b: reportB.analysis.additives.map((x) => x.code).join(', ') || 'None declared',
          },
          {
            label: 'Declared UK Allergens',
            a: reportA.analysis.allergens.declared.map((x) => x.name).join(', ') || 'None tagged',
            b: reportB.analysis.allergens.declared.map((x) => x.name).join(', ') || 'None tagged',
          },
        ]
      : [];

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="flex items-center gap-2.5 text-3xl font-extrabold tracking-tight">
        <GitCompare className="h-7 w-7 text-[var(--fs-accent)]" />
        <span>Side-by-Side Product Comparison</span>
      </h1>
      <p className="mt-2 text-sm text-[var(--fs-ink-muted)]">
        Compare real Open Food Facts product records across UK NPM nutrition, NOVA processing,
        additives, allergens, and data completeness.
      </p>

      <form onSubmit={handleSubmit} className="fs-card mt-6 p-5">
        <div className="grid gap-3 md:grid-cols-2">
          <div>
            <label htmlFor="compare-a" className="block text-xs font-semibold">
              Product A Barcode
            </label>
            <input
              id="compare-a"
              type="text"
              inputMode="numeric"
              value={barcodeA}
              onChange={(e) => setBarcodeA(e.target.value)}
              placeholder="e.g. 5010029000016"
              className="mt-1 w-full rounded-xl border border-[var(--fs-border)] bg-[var(--fs-surface-2)] px-3.5 py-2.5 font-mono text-sm fs-focus"
            />
          </div>
          <div>
            <label htmlFor="compare-b" className="block text-xs font-semibold">
              Product B Barcode
            </label>
            <input
              id="compare-b"
              type="text"
              inputMode="numeric"
              value={barcodeB}
              onChange={(e) => setBarcodeB(e.target.value)}
              placeholder="e.g. 3017620422003"
              className="mt-1 w-full rounded-xl border border-[var(--fs-border)] bg-[var(--fs-surface-2)] px-3.5 py-2.5 font-mono text-sm fs-focus"
            />
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={loading}
            className="rounded-xl bg-[var(--fs-accent)] px-5 py-2.5 text-sm font-semibold text-black hover:opacity-90 disabled:opacity-60 fs-focus"
          >
            {loading ? 'Loading products...' : 'Compare Products'}
          </button>
          <button
            type="button"
            onClick={() => {
              setBarcodeA('5010029000016');
              setBarcodeB('3017620422003');
              fetchPair('5010029000016', '3017620422003');
            }}
            className="rounded-xl border border-[var(--fs-border)] bg-[var(--fs-surface-2)] px-4 py-2.5 text-xs font-semibold hover:border-[var(--fs-accent)]"
          >
            Load real example (Weetabix vs Nutella)
          </button>
        </div>

        {error && <p className="mt-3 text-xs text-[var(--fs-red)]">{error}</p>}
      </form>

      {history.length >= 2 && (
        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-[var(--fs-ink-muted)]">
          <span>Quick-fill from your scan history:</span>
          {history.slice(0, 4).map((h) => (
            <button
              key={h.barcode}
              type="button"
              onClick={() => {
                if (!barcodeA) setBarcodeA(h.barcode);
                else setBarcodeB(h.barcode);
              }}
              className="rounded-md border border-[var(--fs-border)] bg-[var(--fs-surface)] px-2 py-1 hover:border-[var(--fs-accent)]"
            >
              {h.productName}
            </button>
          ))}
        </div>
      )}

      {reportA && reportB && (
        <div className="fs-card mt-8 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--fs-border)] bg-[var(--fs-surface-2)]">
              <tr>
                <th className="p-4 text-xs font-bold uppercase tracking-wider text-[var(--fs-ink-muted)]">
                  Metric
                </th>
                <th className="p-4">
                  <Link href={`/product/${reportA.product.barcode}`} className="font-bold hover:text-[var(--fs-accent)]">
                    {reportA.product.productName ?? reportA.product.barcode}
                  </Link>
                  <div className="font-mono text-xs text-[var(--fs-ink-muted)]">{reportA.product.barcode}</div>
                </th>
                <th className="p-4">
                  <Link href={`/product/${reportB.product.barcode}`} className="font-bold hover:text-[var(--fs-accent)]">
                    {reportB.product.productName ?? reportB.product.barcode}
                  </Link>
                  <div className="font-mono text-xs text-[var(--fs-ink-muted)]">{reportB.product.barcode}</div>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--fs-border)]">
              {rows.map((r) => (
                <tr key={r.label}>
                  <td className="p-4 font-medium text-[var(--fs-ink-muted)]">{r.label}</td>
                  <td className="p-4 font-semibold">{r.a}</td>
                  <td className="p-4 font-semibold">{r.b}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default function ComparePage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-6xl px-4 py-10 text-sm">Loading comparator...</div>}>
      <CompareContent />
    </Suspense>
  );
}
