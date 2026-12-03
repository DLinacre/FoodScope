import type { Metadata } from 'next';
import Link from 'next/link';
import { ExternalLink, Heart } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Voluntary Support',
  description:
    'FoodScope is 100% free with zero paywalls. Optional voluntary support helps cover hosting and maintenance.',
};

export default function SupportPage() {
  const paypalUrl = process.env.NEXT_PUBLIC_LIN4CRE_PAYPAL_URL || null;

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="flex items-center gap-2.5 text-3xl font-extrabold tracking-tight">
        <Heart className="h-7 w-7 text-[var(--fs-accent)]" />
        <span>Support LIN4CRE FoodScope</span>
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-[var(--fs-ink-muted)]">
        FoodScope is completely free to use on Android and the web. Barcode scanning, ingredient
        intelligence, allergen checks, and scoring will never be locked behind subscriptions or
        paywalls.
      </p>

      <div className="fs-card mt-6 p-6">
        <h2 className="text-lg font-bold">Ways to Contribute (100% Voluntary)</h2>
        <ul className="mt-3 space-y-2.5 text-sm text-[var(--fs-ink-muted)]">
          <li>
            • <strong className="text-[var(--fs-ink)]">Improve Open Food Data:</strong> Contribute
            missing nutrition labels and product photographs directly on{' '}
            <a
              href="https://world.openfoodfacts.org/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[var(--fs-accent)] hover:underline"
            >
              Open Food Facts
            </a>{' '}
            so everyone benefits.
          </li>
          <li>
            • <strong className="text-[var(--fs-ink)]">Report Bugs &amp; Evidence Updates:</strong>{' '}
            Open an issue or pull request on{' '}
            <a
              href="https://github.com/DLinacre/FoodScope"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[var(--fs-accent)] hover:underline"
            >
              GitHub (DLinacre/FoodScope)
            </a>
            .
          </li>
        </ul>

        {paypalUrl && (
          <div className="mt-6">
            <a
              href={paypalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--fs-accent)] px-5 py-2.5 text-sm font-semibold text-black hover:opacity-90"
            >
              <span>Voluntary PayPal Support</span>
              <ExternalLink className="h-4 w-4" />
            </a>
          </div>
        )}

        <div className="mt-6 border-t border-[var(--fs-border)] pt-4">
          <Link href="/scan" className="text-xs font-semibold text-[var(--fs-accent)] hover:underline">
            Return to FoodScope Scanner →
          </Link>
        </div>
      </div>
    </div>
  );
}
