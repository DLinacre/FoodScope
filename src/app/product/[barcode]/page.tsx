import type { Metadata } from 'next';
import Link from 'next/link';
import { lookupAndAnalyseProduct } from '@/lib/product-service';
import { ProductReportView } from '@/components/ProductReportView';
import { BarcodeQuickLookup } from '@/components/BarcodeQuickLookup';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ barcode: string }>;
}): Promise<Metadata> {
  const { barcode } = await params;
  return {
    title: `Product ${barcode} Analysis`,
    description: `FoodScope ingredient, additive, allergen, and UK NPM nutrition analysis for barcode ${barcode}.`,
    alternates: {
      canonical: `/product/${encodeURIComponent(barcode)}`,
    },
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ barcode: string }>;
}) {
  const { barcode } = await params;
  const result = await lookupAndAnalyseProduct(barcode, { includeAlternatives: true });

  if (!result.ok) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <div className="fs-card p-8">
          <span className="rounded-md border border-[var(--fs-border)] bg-[var(--fs-surface-2)] px-2.5 py-1 font-mono text-xs text-[var(--fs-ink-muted)]">
            Barcode: {barcode}
          </span>
          <h1 className="mt-4 text-2xl font-extrabold">
            {result.code === 'not_found'
              ? 'Product Not Found in Open Food Facts'
              : result.code === 'invalid_barcode'
                ? 'Invalid Barcode Format'
                : 'Source Temporarily Unavailable'}
          </h1>
          <p className="mt-2 text-sm text-[var(--fs-ink-muted)]">{result.message}</p>

          <div className="mt-6 rounded-xl border border-[var(--fs-border)] bg-[var(--fs-surface-2)] p-4 text-sm">
            <p className="font-semibold">What you can do right now:</p>
            <ul className="mt-2 space-y-1.5 text-xs text-[var(--fs-ink-muted)]">
              <li>• Check the barcode digits and try another lookup below.</li>
              <li>
                • Photograph or paste the physical ingredients label in the{' '}
                <Link href="/scan" className="text-[var(--fs-accent)] hover:underline">
                  Label OCR Analyser
                </Link>
                .
              </li>
              <li>• FoodScope never invents placeholder product data when a barcode is missing.</li>
            </ul>
          </div>

          <div className="mt-6">
            <BarcodeQuickLookup />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 no-print">
        <div className="text-xs text-[var(--fs-ink-muted)]">
          <Link href="/" className="hover:text-[var(--fs-accent)]">
            Home
          </Link>{' '}
          /{' '}
          <Link href="/scan" className="hover:text-[var(--fs-accent)]">
            Scanner
          </Link>{' '}
          / <span className="font-mono">{result.report.product.barcode}</span>
        </div>
      </div>

      <ProductReportView report={result.report} />
    </div>
  );
}
