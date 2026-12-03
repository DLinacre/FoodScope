import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ExternalLink } from 'lucide-react';
import { getAdditiveBySlug, getAllAdditives } from '@foodscope/core';
import { EvidenceBadge } from '@/components/EvidenceBadge';

export function generateStaticParams() {
  return getAllAdditives().map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const additive = getAdditiveBySlug(slug);
  if (!additive) return { title: 'Additive Not Found' };
  return {
    title: `${additive.eNumber} (${additive.name}) — Additive Register`,
    description: `${additive.eNumber} ${additive.name}: GB status ${additive.gbStatus}. ${additive.efsaAdiLabel}`,
  };
}

export default async function AdditiveDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const additive = getAdditiveBySlug(slug);
  if (!additive) notFound();

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="text-xs text-[var(--fs-ink-muted)]">
        <Link href="/additives" className="hover:text-[var(--fs-accent)]">
          Additives
        </Link>{' '}
        / <span className="font-mono">{additive.eNumber}</span>
      </div>

      <article className="fs-card mt-4 p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="rounded-md bg-[var(--fs-accent-soft)] px-3 py-1 font-mono text-sm font-bold text-[var(--fs-accent)]">
            {additive.eNumber}
          </span>
          <EvidenceBadge level={additive.evidenceClassification} />
        </div>

        <h1 className="mt-3 text-3xl font-extrabold tracking-tight">{additive.name}</h1>
        <p className="mt-1 text-sm capitalize text-[var(--fs-ink-muted)]">
          Functional class: {additive.category.replace(/_/g, ' ')}
          {additive.commonAliases.length > 0
            ? ` · Also known as ${additive.commonAliases.join(', ')}`
            : ''}
        </p>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="fs-surface-2 rounded-xl p-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--fs-ink-muted)]">
              Great Britain (England, Scotland, Wales)
            </h2>
            <p className="mt-1.5 font-semibold text-[var(--fs-accent)]">{additive.gbStatus}</p>
          </div>
          <div className="fs-surface-2 rounded-xl p-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--fs-ink-muted)]">
              Northern Ireland &amp; European Union
            </h2>
            <p className="mt-1.5 font-semibold">{additive.niEuStatus}</p>
          </div>
        </div>

        <div className="mt-6 space-y-5 text-sm leading-relaxed">
          <div>
            <h2 className="text-base font-bold">Function &amp; Typical Foods</h2>
            <p className="mt-1.5 text-[var(--fs-ink-muted)]">{additive.functionSummary}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {additive.typicalFoods.map((food) => (
                <span
                  key={food}
                  className="rounded-lg border border-[var(--fs-border)] bg-[var(--fs-surface-2)] px-2.5 py-1 text-xs"
                >
                  {food}
                </span>
              ))}
            </div>
          </div>

          <div>
            <h2 className="text-base font-bold">EFSA Toxicological Reference &amp; Scientific Evidence</h2>
            <p className="mt-1 text-xs font-semibold text-[var(--fs-accent)]">
              {additive.efsaAdiLabel}
            </p>
            <p className="mt-1.5 text-[var(--fs-ink-muted)]">{additive.scientificSummary}</p>
          </div>

          <div>
            <h2 className="text-base font-bold">Conditions of Use &amp; Jurisdiction Notes</h2>
            <p className="mt-1.5 text-[var(--fs-ink-muted)]">{additive.regulatoryNotes}</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="fs-surface-2 rounded-xl p-4 text-xs">
              <h3 className="font-bold">Dietary Origin</h3>
              <p className="mt-1 text-[var(--fs-ink-muted)]">{additive.dietaryNotes}</p>
            </div>
            <div className="fs-surface-2 rounded-xl p-4 text-xs">
              <h3 className="font-bold">Allergen / Labelling Note</h3>
              <p className="mt-1 text-[var(--fs-ink-muted)]">
                {additive.allergenNote ?? 'Not classified among the 14 UK mandatory food allergens.'}
              </p>
            </div>
          </div>

          <div className="border-t border-[var(--fs-border)] pt-5">
            <h3 className="text-sm font-bold">Official Sources (Reviewed {additive.lastReviewed})</h3>
            <ul className="mt-2 space-y-1.5 text-xs">
              {additive.sourceUrls.map((url) => (
                <li key={url}>
                  <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[var(--fs-accent)] hover:underline"
                  >
                    <span>{url}</span>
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
