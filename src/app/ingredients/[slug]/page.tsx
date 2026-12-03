import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ExternalLink } from 'lucide-react';
import { getAllIngredients, getIngredientBySlug } from '@foodscope/core';
import { EvidenceBadge } from '@/components/EvidenceBadge';

export function generateStaticParams() {
  return getAllIngredients().map((i) => ({ slug: i.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const item = getIngredientBySlug(slug);
  if (!item) return { title: 'Ingredient Not Found' };
  return {
    title: `${item.name} — Ingredient Intelligence`,
    description: item.plainEnglish.slice(0, 155),
  };
}

export default async function IngredientDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const item = getIngredientBySlug(slug);
  if (!item) notFound();

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="text-xs text-[var(--fs-ink-muted)]">
        <Link href="/ingredients" className="hover:text-[var(--fs-accent)]">
          Ingredients
        </Link>{' '}
        / <span>{item.name}</span>
      </div>

      <article className="fs-card mt-4 p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-bold uppercase tracking-wider text-[var(--fs-accent)]">
            {item.group}
          </span>
          <EvidenceBadge level={item.evidenceQuality} />
        </div>

        <h1 className="mt-2 text-3xl font-extrabold tracking-tight">{item.name}</h1>
        <p className="mt-1 text-sm italic text-[var(--fs-ink-muted)]">
          {item.scientificName}
          {item.eNumber ? ` · ${item.eNumber}` : ''}
        </p>

        {item.commonAliases.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {item.commonAliases.map((alias) => (
              <span
                key={alias}
                className="rounded-md border border-[var(--fs-border)] bg-[var(--fs-surface-2)] px-2.5 py-1 text-xs text-[var(--fs-ink-muted)]"
              >
                Alias: {alias}
              </span>
            ))}
          </div>
        )}

        <div className="mt-6 space-y-5 text-sm leading-relaxed">
          <div>
            <h2 className="text-base font-bold">What is it &amp; what does the evidence say?</h2>
            <p className="mt-1.5 text-[var(--fs-ink-muted)]">{item.plainEnglish}</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="fs-surface-2 rounded-xl p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--fs-ink-muted)]">
                Food Function
              </h3>
              <p className="mt-1.5 text-sm">{item.function}</p>
            </div>
            <div className="fs-surface-2 rounded-xl p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--fs-ink-muted)]">
                Regulatory Status &amp; Jurisdiction
              </h3>
              <p className="mt-1.5 text-sm">{item.regulatoryStatus}</p>
              <p className="mt-1 text-xs text-[var(--fs-ink-muted)]">{item.jurisdiction}</p>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-bold">Typical Food Applications</h3>
            <div className="mt-2 flex flex-wrap gap-2">
              {item.typicalApplications.map((app) => (
                <span
                  key={app}
                  className="rounded-lg border border-[var(--fs-border)] bg-[var(--fs-surface-2)] px-3 py-1 text-xs"
                >
                  {app}
                </span>
              ))}
            </div>
          </div>

          {item.preferenceNote && (
            <div className="rounded-xl border border-[var(--fs-border)] bg-[var(--fs-surface-2)] p-4 text-xs text-[var(--fs-ink-muted)]">
              <strong className="text-[var(--fs-ink)]">Personal Preference Separation: </strong>
              {item.preferenceNote}
            </div>
          )}

          <div className="border-t border-[var(--fs-border)] pt-5">
            <h3 className="text-sm font-bold">Source References (Reviewed {item.lastReviewed})</h3>
            <ul className="mt-2 space-y-1.5 text-xs">
              {item.references.map((ref) => (
                <li key={ref.url}>
                  <a
                    href={ref.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[var(--fs-accent)] hover:underline"
                  >
                    <span>{ref.title}</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </article>
    </div>
  );
}
