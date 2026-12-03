import type { Metadata } from 'next';
import { ExternalLink } from 'lucide-react';
import { getSourcesManifest } from '@foodscope/core';

export const metadata: Metadata = {
  title: 'Data Sources & Licences',
  description:
    'Complete attribution, licences, rate limits, jurisdictions, and known limitations for every dataset powering LIN4CRE FoodScope.',
};

export default function SourcesPage() {
  const manifest = getSourcesManifest();

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-extrabold tracking-tight">Data Sources, Licences &amp; Limitations</h1>
      <p className="mt-2 text-sm text-[var(--fs-ink-muted)]">
        Last reviewed: {manifest.lastReviewed}. FoodScope uses only real, attributable open datasets and
        official public registers.
      </p>

      <div className="mt-8 space-y-4">
        {manifest.sources.map((src) => (
          <article key={src.id} className="fs-card p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold">{src.name}</h2>
                <p className="text-xs text-[var(--fs-ink-muted)]">
                  Provider: {src.provider} · Jurisdiction: {src.jurisdiction}
                </p>
              </div>
              <a
                href={src.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--fs-border)] bg-[var(--fs-surface-2)] px-3 py-1.5 text-xs font-semibold text-[var(--fs-accent)] hover:border-[var(--fs-accent)]"
              >
                <span>Source Website</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>

            <dl className="mt-4 grid gap-3 text-xs sm:grid-cols-2">
              <div className="fs-surface-2 rounded-xl p-3">
                <dt className="font-bold">Licence</dt>
                <dd className="mt-1 text-[var(--fs-ink-muted)]">{src.licence}</dd>
              </div>
              <div className="fs-surface-2 rounded-xl p-3">
                <dt className="font-bold">Known Limitations</dt>
                <dd className="mt-1 text-[var(--fs-ink-muted)]">{src.limitations}</dd>
              </div>
            </dl>
          </article>
        ))}
      </div>
    </div>
  );
}
