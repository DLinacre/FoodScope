'use client';

import { useRouter } from 'next/navigation';
import { FormEvent, useState } from 'react';
import { Search, ArrowRight } from 'lucide-react';

const SAMPLE_REAL_BARCODES = [
  { code: '3017620422003', label: '3017620422003 (Nutella)' },
  { code: '5449000000996', label: '5449000000996 (Coca-Cola)' },
  { code: '5000159461122', label: '5000159461122 (Snickers)' },
  { code: '5010029000016', label: '5010029000016 (Weetabix)' },
];

export function BarcodeQuickLookup({ compact = false }: { compact?: boolean }) {
  const router = useRouter();
  const [barcode, setBarcode] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = barcode.trim().replace(/\s+/g, '');
    if (!/^\d{8,14}$/.test(cleaned)) {
      setError('Enter an 8 to 14 digit EAN/UPC barcode (digits only).');
      return;
    }
    setError(null);
    router.push(`/product/${encodeURIComponent(cleaned)}`);
  };

  return (
    <div>
      <form onSubmit={handleSubmit} className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--fs-ink-muted)]"
            aria-hidden="true"
          />
          <label htmlFor="quick-barcode-input" className="sr-only">
            Enter product barcode
          </label>
          <input
            id="quick-barcode-input"
            type="text"
            inputMode="numeric"
            value={barcode}
            onChange={(e) => setBarcode(e.target.value)}
            placeholder="Enter barcode (e.g. 5010029000016 or 3017620422003)"
            className="w-full rounded-xl border border-[var(--fs-border)] bg-[var(--fs-surface)] py-3 pl-10 pr-4 text-sm font-mono placeholder:font-sans placeholder:text-[var(--fs-ink-muted)] fs-focus"
          />
        </div>
        <button
          type="submit"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--fs-accent)] px-5 py-3 text-sm font-semibold text-black hover:opacity-90 fs-focus"
        >
          <span>Look up</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </form>
      {error && <p className="mt-2 text-xs text-[var(--fs-red)]">{error}</p>}
      {!compact && (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-[var(--fs-ink-muted)]">
          <span>Try real Open Food Facts barcodes:</span>
          {SAMPLE_REAL_BARCODES.map((sample) => (
            <button
              key={sample.code}
              type="button"
              onClick={() => router.push(`/product/${sample.code}`)}
              className="rounded-md border border-[var(--fs-border)] bg-[var(--fs-surface)] px-2 py-1 font-mono text-[11px] hover:border-[var(--fs-accent)] hover:text-[var(--fs-accent)] fs-focus"
            >
              {sample.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
