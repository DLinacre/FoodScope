import type { Metadata } from 'next';
import { ExternalLink, FlaskConical } from 'lucide-react';
import { getAllContaminantsResearch, getContaminantsPolicy } from '@foodscope/core';
import { EvidenceBadge } from '@/components/EvidenceBadge';

export const metadata: Metadata = {
  title: 'Scientific & Contaminant Research Library',
  description:
    'Evidence-based EFSA and UK FSA summaries for heavy metals, microplastics, mycotoxins, acrylamide, and glyphosate—plus dataset update tracking.',
};

const RESEARCH_UPDATES = [
  {
    date: '2026-06',
    source: 'EFSA Metals in Food Review',
    change: 'Re-confirmed Tolerable Weekly Intakes for methylmercury (1.3 µg/kg bw) and inorganic mercury (4.0 µg/kg bw) while ongoing fish risk-benefit work continues.',
    impact: 'Reference values updated in Contaminant Research Library; product scores unaffected (no batch lab extrapolation).',
  },
  {
    date: '2026-04-30',
    source: 'EFSA OpenFoodTox 3.0 (Zenodo 19388272)',
    change: 'Migrated toxicological reference database to IUCLID 6 covering 7,880 substances and 19,452 toxicological reference values.',
    impact: 'Expanded ADI/TWI reference citations across FoodScope additive & contaminant pages.',
  },
  {
    date: '2026-02-19',
    source: 'UK FSA Regulated Products Register',
    change: 'Authorised E 960b(ii) Rebaudioside M from Saccharomyces cerevisiae fermentation and consolidated E 960a–c steviol glycoside determinations in GB.',
    impact: 'Added E 960b GB authorisation record and update date in FoodScope Additive Register.',
  },
];

export default function ResearchPage() {
  const contaminants = getAllContaminantsResearch();
  const policy = getContaminantsPolicy();

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="max-w-3xl">
        <h1 className="text-3xl font-extrabold tracking-tight">
          Scientific &amp; Contaminant Research Library
        </h1>
        <p className="mt-2 text-sm text-[var(--fs-ink-muted)]">
          Independent toxicological summaries from EFSA OpenFoodTox 3.0, EFSA CONTAM opinions, and
          Commission Regulation (EU) 2023/915.
        </p>
      </div>

      <div className="mt-6 rounded-xl border border-amber-500/30 bg-amber-500/10 p-5 text-sm">
        <div className="flex items-center gap-2 font-bold text-amber-200">
          <FlaskConical className="h-4 w-4" />
          <span>Strict Laboratory Evidence Policy</span>
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-[var(--fs-ink-muted)]">
          {policy.policy}
        </p>
      </div>

      <div className="mt-8 grid gap-5 md:grid-cols-2">
        {contaminants.map((item) => (
          <article key={item.slug} className="fs-card flex flex-col justify-between p-6">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[var(--fs-accent)]">
                  {item.category}
                </span>
                <EvidenceBadge level={item.evidenceClassification} />
              </div>

              <h2 className="mt-2 text-xl font-bold">{item.name}</h2>

              <div className="mt-3 rounded-lg border border-[var(--fs-border)] bg-[var(--fs-surface-2)] p-3 text-xs">
                <div className="font-semibold">Reference Value ({item.efsaYear}):</div>
                <div className="mt-0.5 text-[var(--fs-ink-muted)]">{item.efsaReferenceValue}</div>
              </div>

              <p className="mt-3 text-sm leading-relaxed text-[var(--fs-ink-muted)]">
                {item.summary}
              </p>

              <p className="mt-3 text-xs text-[var(--fs-ink-muted)]">
                <strong className="text-[var(--fs-ink)]">Common dietary sources:</strong>{' '}
                {item.commonDietarySources}
              </p>
              <p className="mt-1 text-xs text-[var(--fs-ink-muted)]">
                <strong className="text-[var(--fs-ink)]">Regulatory framework:</strong>{' '}
                {item.regulatoryFramework}
              </p>
            </div>

            <div className="mt-4 border-t border-[var(--fs-border)] pt-3">
              <a
                href={item.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--fs-accent)] hover:underline"
              >
                <span>{item.sourceName}</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </article>
        ))}
      </div>

      {/* Research Updates Tracking */}
      <section className="mt-12 fs-card p-6">
        <h2 className="text-xl font-bold">Regulatory &amp; Scientific Dataset Updates</h2>
        <p className="mt-1 text-xs text-[var(--fs-ink-muted)]">
          Tracks upstream changes in supported UK FSA and EFSA datasets and whether scoring or
          classification rules were affected.
        </p>

        <div className="mt-4 space-y-3">
          {RESEARCH_UPDATES.map((u) => (
            <div key={u.source} className="fs-surface-2 rounded-xl p-4 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold">{u.source}</span>
                <span className="font-mono text-xs text-[var(--fs-accent)]">{u.date}</span>
              </div>
              <p className="mt-1.5 text-xs text-[var(--fs-ink-muted)]">{u.change}</p>
              <p className="mt-1 text-xs text-[var(--fs-ink)]">
                <strong>Classification impact:</strong> {u.impact}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
