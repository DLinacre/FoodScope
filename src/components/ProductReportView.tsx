'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bookmark,
  CheckCircle2,
  Download,
  ExternalLink,
  FileWarning,
  FlaskConical,
  GitCompare,
  Info,
  Printer,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import {
  compareLabelWithDatabase,
  DEFAULT_PERSONAL_PROFILE,
  evaluateProfileCompatibility,
  matchIngredientsInText,
  PersonalFoodProfile,
  ProductAnalysisReport,
} from '@foodscope/core';
import {
  cacheProductReport,
  getFavourites,
  getLocalProfile,
  recordScanHistory,
  saveLocalProfile,
  toggleFavourite,
} from '@/lib/local-store';
import { EvidenceBadge } from './EvidenceBadge';
import { ScoreRing } from './ScoreRing';

const COMPLETENESS_LABELS = {
  well_documented: {
    label: 'Well documented record',
    classes: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
  },
  partially_documented: {
    label: 'Partially documented record',
    classes: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
  },
  poorly_documented: {
    label: 'Poorly documented record',
    classes: 'border-rose-500/40 bg-rose-500/15 text-rose-300',
  },
};

export function ProductReportView({
  report,
  cachedOfflineTimestamp = null,
}: {
  report: ProductAnalysisReport;
  cachedOfflineTimestamp?: string | null;
}) {
  const { product, analysis, contaminants, alternatives } = report;
  const [profile, setProfile] = useState<PersonalFoodProfile>(DEFAULT_PERSONAL_PROFILE);
  const [isSaved, setIsSaved] = useState(false);
  const [discrepancyInput, setDiscrepancyInput] = useState('');
  const [discrepancyResult, setDiscrepancyResult] = useState<{
    hasDiscrepancy: boolean;
    differences: string[];
  } | null>(null);
  const [showContributeConsent, setShowContributeConsent] = useState(false);
  const [consentChecked, setConsentChecked] = useState(false);

  useEffect(() => {
    const id = window.setTimeout(() => {
      setProfile(getLocalProfile());
      const favs = getFavourites();
      setIsSaved(favs.some((f) => f.barcode === product.barcode));
      if (product.barcode !== 'manual-ocr') {
        recordScanHistory(report);
        cacheProductReport(report);
      }
    }, 0);
    return () => window.clearTimeout(id);
  }, [product.barcode, report]);

  const compatibility = useMemo(
    () => evaluateProfileCompatibility(product, analysis, profile),
    [product, analysis, profile],
  );

  const matchedIntel = useMemo(
    () => matchIngredientsInText(product.ingredientsText),
    [product.ingredientsText],
  );

  const completenessInfo = COMPLETENESS_LABELS[analysis.dataCompleteness];

  const handleToggleFavourite = () => {
    const res = toggleFavourite(report);
    setIsSaved(res.saved);
  };

  const handleExportJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      disclaimer: analysis.disclaimer,
      report,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `foodscope-${product.barcode}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const handleRunDiscrepancy = () => {
    if (!discrepancyInput.trim()) return;
    setDiscrepancyResult(compareLabelWithDatabase(discrepancyInput, product.ingredientsText));
  };

  const handleToggleSeedOilPref = () => {
    const next = { ...profile, avoidSeedOils: !profile.avoidSeedOils };
    setProfile(next);
    saveLocalProfile(next);
  };

  return (
    <div className="space-y-6">
      {cachedOfflineTimestamp && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-amber-200">
          <strong>Offline Cached Record:</strong> Showing locally cached data retrieved at{' '}
          {new Date(cachedOfflineTimestamp).toLocaleString()}. Live updates could not be fetched.
        </div>
      )}

      {/* Header card */}
      <section className="fs-card p-6">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
            {product.imageFrontUrl ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={product.imageFrontUrl}
                alt={product.productName ?? `Product ${product.barcode}`}
                className="h-28 w-28 shrink-0 rounded-xl border border-[var(--fs-border)] bg-white object-contain p-1"
              />
            ) : (
              <div className="flex h-28 w-28 shrink-0 items-center justify-center rounded-xl border border-[var(--fs-border)] bg-[var(--fs-surface-2)] text-xs text-[var(--fs-ink-muted)]">
                No Photo
              </div>
            )}

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md border border-[var(--fs-border)] bg-[var(--fs-surface-2)] px-2 py-0.5 font-mono text-xs text-[var(--fs-ink-muted)]">
                  {product.normalizedFormat}: {product.barcode}
                </span>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${completenessInfo.classes}`}
                >
                  {completenessInfo.label}
                </span>
                {product.quantity && (
                  <span className="text-xs text-[var(--fs-ink-muted)]">{product.quantity}</span>
                )}
              </div>

              <h1 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">
                {product.productName ?? 'Unnamed Product Record'}
              </h1>
              <p className="mt-1 text-sm text-[var(--fs-ink-muted)]">
                {product.brands ?? 'Brand not listed on source record'}
              </p>

              <div className="mt-4 flex flex-wrap gap-2 no-print">
                {product.barcode !== 'manual-ocr' && (
                  <button
                    type="button"
                    onClick={handleToggleFavourite}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold fs-focus ${
                      isSaved
                        ? 'border-[var(--fs-accent)] bg-[var(--fs-accent-soft)] text-[var(--fs-accent)]'
                        : 'border-[var(--fs-border)] bg-[var(--fs-surface-2)] hover:border-[var(--fs-accent)]'
                    }`}
                  >
                    <Bookmark className="h-3.5 w-3.5" />
                    <span>{isSaved ? 'Saved' : 'Save'}</span>
                  </button>
                )}

                {product.barcode !== 'manual-ocr' && (
                  <Link
                    href={`/compare?a=${encodeURIComponent(product.barcode)}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--fs-border)] bg-[var(--fs-surface-2)] px-3 py-1.5 text-xs font-semibold hover:border-[var(--fs-accent)] fs-focus"
                  >
                    <GitCompare className="h-3.5 w-3.5" />
                    <span>Compare</span>
                  </Link>
                )}

                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--fs-border)] bg-[var(--fs-surface-2)] px-3 py-1.5 text-xs font-semibold hover:border-[var(--fs-accent)] fs-focus"
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span>Print Report</span>
                </button>

                <button
                  type="button"
                  onClick={handleExportJson}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--fs-border)] bg-[var(--fs-surface-2)] px-3 py-1.5 text-xs font-semibold hover:border-[var(--fs-accent)] fs-focus"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Export JSON</span>
                </button>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-[var(--fs-border)] bg-[var(--fs-surface-2)] p-4 lg:min-w-[330px]">
            <ScoreRing
              score={analysis.overallScore}
              calculable={analysis.calculable}
              bandLabel={analysis.band?.label ?? null}
              confidence={analysis.confidence}
            />
          </div>
        </div>

        {/* Score component bars */}
        <div className="mt-6 grid gap-3 border-t border-[var(--fs-border)] pt-5 sm:grid-cols-3">
          <div className="fs-surface-2 rounded-xl p-3.5">
            <div className="text-xs text-[var(--fs-ink-muted)]">Nutrition (UK NPM)</div>
            <div className="mt-1 text-lg font-bold">
              {analysis.components.nutritionScore !== null
                ? `${analysis.components.nutritionScore} / ${analysis.components.nutritionMax}`
                : 'Not calculable'}
            </div>
          </div>
          <div className="fs-surface-2 rounded-xl p-3.5">
            <div className="text-xs text-[var(--fs-ink-muted)]">Processing (NOVA 1–4)</div>
            <div className="mt-1 text-lg font-bold">
              {analysis.components.processingScore !== null
                ? `${analysis.components.processingScore} / ${analysis.components.processingMax}`
                : 'Unavailable'}
            </div>
          </div>
          <div className="fs-surface-2 rounded-xl p-3.5">
            <div className="text-xs text-[var(--fs-ink-muted)]">Additive Context</div>
            <div className="mt-1 text-lg font-bold">
              {analysis.components.additiveContextScore !== null
                ? `${analysis.components.additiveContextScore} / ${analysis.components.additiveContextMax}`
                : 'Unavailable'}
            </div>
          </div>
        </div>
      </section>

      {/* Positives, Concerns, Missing Data */}
      <section className="grid gap-4 md:grid-cols-2">
        <div className="fs-card p-5">
          <h2 className="flex items-center gap-2 text-base font-bold">
            <CheckCircle2 className="h-4 w-4 text-[var(--fs-accent)]" />
            <span>Positive Characteristics</span>
          </h2>
          {analysis.positives.length > 0 ? (
            <ul className="mt-3 space-y-2 text-sm text-[var(--fs-ink-muted)]">
              {analysis.positives.map((p) => (
                <li key={p} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--fs-accent)]" />
                  <span>{p}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-[var(--fs-ink-muted)]">
              No positive thresholds met or insufficient data to confirm.
            </p>
          )}
        </div>

        <div className="fs-card p-5">
          <h2 className="flex items-center gap-2 text-base font-bold">
            <AlertTriangle className="h-4 w-4 text-[var(--fs-amber)]" />
            <span>Relevant Concerns &amp; Limitations</span>
          </h2>
          {analysis.concerns.length > 0 || analysis.missingDataNotes.length > 0 ? (
            <ul className="mt-3 space-y-2 text-sm text-[var(--fs-ink-muted)]">
              {analysis.concerns.map((c) => (
                <li key={c} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--fs-amber)]" />
                  <span className="text-[var(--fs-ink)]">{c}</span>
                </li>
              ))}
              {analysis.missingDataNotes.map((m) => (
                <li key={m} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-zinc-400" />
                  <span>{m}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-[var(--fs-ink-muted)]">
              No major nutritional or additive flags identified from available data.
            </p>
          )}
        </div>
      </section>

      {/* Personal Compatibility (Strictly separated from scientific score) */}
      <section className="fs-card p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-bold">Personal Food Profile Compatibility</h2>
            <p className="text-xs text-[var(--fs-ink-muted)]">
              Stored strictly on your device. Personal preferences never alter the objective FoodScope Score.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 no-print">
            <button
              type="button"
              onClick={handleToggleSeedOilPref}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium fs-focus ${
                profile.avoidSeedOils
                  ? 'border-[var(--fs-accent)] bg-[var(--fs-accent-soft)] text-[var(--fs-accent)]'
                  : 'border-[var(--fs-border)] bg-[var(--fs-surface-2)]'
              }`}
            >
              {profile.avoidSeedOils ? 'Seed oil filter: ON' : 'Flag seed oils'}
            </button>
            <Link
              href="/scan#profile"
              className="rounded-lg border border-[var(--fs-border)] bg-[var(--fs-surface-2)] px-3 py-1.5 text-xs font-medium hover:border-[var(--fs-accent)]"
            >
              Configure Profile
            </Link>
          </div>
        </div>

        <div className="mt-4 rounded-xl border border-[var(--fs-border)] bg-[var(--fs-surface-2)] p-4">
          <div className="text-sm font-semibold">{compatibility.headline}</div>
          {compatibility.flags.length > 0 && (
            <ul className="mt-2 space-y-1.5 text-sm">
              {compatibility.flags.map((flag, idx) => (
                <li
                  key={idx}
                  className={
                    flag.severity === 'high'
                      ? 'text-[var(--fs-red)]'
                      : flag.severity === 'medium'
                        ? 'text-[var(--fs-amber)]'
                        : 'text-[var(--fs-ink-muted)]'
                  }
                >
                  • {flag.message}
                </li>
              ))}
            </ul>
          )}
          <p className="mt-3 text-xs text-[var(--fs-ink-muted)]">{compatibility.safetyNotice}</p>
        </div>
      </section>

      {/* Nutrition + UK NPM */}
      <section className="fs-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold">Nutrition Assessment (per 100g / 100ml)</h2>
          <Link href="/methodology" className="text-xs font-medium text-[var(--fs-accent)] hover:underline">
            UK NPM Methodology
          </Link>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-5">
          {[
            { label: 'Energy', val: product.nutriments.energyKcal !== null ? `${Math.round(product.nutriments.energyKcal)} kcal` : 'No data', sub: product.nutriments.energyKj !== null ? `${Math.round(product.nutriments.energyKj)} kJ` : null },
            { label: 'Fat', val: product.nutriments.fatG !== null ? `${product.nutriments.fatG.toFixed(1)} g` : 'No data' },
            { label: 'Saturated Fat', val: product.nutriments.saturatedFatG !== null ? `${product.nutriments.saturatedFatG.toFixed(1)} g` : 'No data' },
            { label: 'Carbohydrates', val: product.nutriments.carbohydratesG !== null ? `${product.nutriments.carbohydratesG.toFixed(1)} g` : 'No data' },
            { label: 'Sugars', val: product.nutriments.sugarsG !== null ? `${product.nutriments.sugarsG.toFixed(1)} g` : 'No data' },
            { label: 'Dietary Fibre', val: product.nutriments.fiberG !== null ? `${product.nutriments.fiberG.toFixed(1)} g` : 'Not declared' },
            { label: 'Protein', val: product.nutriments.proteinsG !== null ? `${product.nutriments.proteinsG.toFixed(1)} g` : 'No data' },
            { label: 'Salt', val: product.nutriments.saltG !== null ? `${product.nutriments.saltG.toFixed(2)} g` : 'No data' },
            {
              label: 'UK NPM Net Score',
              val: analysis.npm.calculable ? `${analysis.npm.netScore}` : 'Insufficient data',
              sub: analysis.npm.calculable
                ? `A=${analysis.npm.aPoints?.total} − C=${analysis.npm.cPoints?.total}`
                : null,
            },
          ].map((item) => (
            <div key={item.label} className="fs-surface-2 rounded-xl p-3">
              <div className="text-xs text-[var(--fs-ink-muted)]">{item.label}</div>
              <div className="mt-1 text-base font-bold">{item.val}</div>
              {item.sub && <div className="text-[11px] text-[var(--fs-ink-muted)]">{item.sub}</div>}
            </div>
          ))}
        </div>
      </section>

      {/* NOVA Processing & Ingredients */}
      <section className="grid gap-6 lg:grid-cols-2">
        <div className="fs-card p-6">
          <h2 className="text-lg font-bold">Processing Classification (NOVA)</h2>
          <div className="mt-3 rounded-xl border border-[var(--fs-border)] bg-[var(--fs-surface-2)] p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold">{analysis.nova.label}</span>
              {analysis.nova.group && (
                <span className="rounded-md bg-[var(--fs-accent-soft)] px-2.5 py-0.5 text-xs font-bold text-[var(--fs-accent)]">
                  Group {analysis.nova.group}
                </span>
              )}
            </div>
            <p className="mt-2 text-sm text-[var(--fs-ink-muted)]">{analysis.nova.explanation}</p>
            {analysis.nova.markersDetected.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {analysis.nova.markersDetected.map((marker) => (
                  <span
                    key={marker}
                    className="rounded-md border border-[var(--fs-border)] px-2 py-0.5 text-xs text-[var(--fs-ink)]"
                  >
                    {marker}
                  </span>
                ))}
              </div>
            )}
          </div>

          <h3 className="mt-5 text-sm font-bold">Ingredients List</h3>
          <p className="mt-2 text-sm leading-relaxed text-[var(--fs-ink-muted)]">
            {product.ingredientsText ?? 'No ingredients list recorded in this database entry.'}
          </p>

          {analysis.oils.length > 0 && (
            <div className="mt-4 rounded-xl border border-[var(--fs-border)] bg-[var(--fs-surface-2)] p-3.5 text-xs">
              <span className="font-semibold">Detected Fats &amp; Oils: </span>
              {analysis.oils.map((o) => `${o.name}${o.isSeedOil ? ' (seed oil)' : ''}`).join(', ')}
            </div>
          )}

          {matchedIntel.length > 0 && (
            <div className="mt-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--fs-ink-muted)]">
                Plain-English Ingredient Explainer
              </h3>
              <div className="mt-2 space-y-2">
                {matchedIntel.map((intel) => (
                  <Link
                    key={intel.slug}
                    href={`/ingredients/${intel.slug}`}
                    className="block rounded-xl border border-[var(--fs-border)] bg-[var(--fs-surface-2)] p-3 hover:border-[var(--fs-accent)]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold">{intel.name}</span>
                      <EvidenceBadge level={intel.evidenceQuality} />
                    </div>
                    <p className="mt-1 text-xs text-[var(--fs-ink-muted)] line-clamp-2">
                      {intel.plainEnglish}
                    </p>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Allergens */}
        <div className="fs-card p-6">
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <ShieldAlert className="h-5 w-5 text-[var(--fs-amber)]" />
            <span>UK 14 Allergen Analysis</span>
          </h2>
          <p className="mt-1 text-xs text-[var(--fs-ink-muted)]">{analysis.allergens.disclaimer}</p>

          <div className="mt-4 space-y-4">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--fs-red)]">
                Declared Allergens ({analysis.allergens.declared.length})
              </h3>
              {analysis.allergens.declared.length > 0 ? (
                <ul className="mt-2 space-y-2">
                  {analysis.allergens.declared.map((a) => (
                    <li
                      key={a.id}
                      className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-sm"
                    >
                      <div className="font-semibold">{a.name}</div>
                      <div className="text-xs text-[var(--fs-ink-muted)]">{a.evidence.join(' · ')}</div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1 text-xs text-[var(--fs-ink-muted)]">
                  None explicitly declared in source allergen tags (not a guarantee of allergen-free status).
                </p>
              )}
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--fs-amber)]">
                Inferred from Ingredient Text ({analysis.allergens.inferred.length})
              </h3>
              {analysis.allergens.inferred.length > 0 ? (
                <ul className="mt-2 space-y-2">
                  {analysis.allergens.inferred.map((a) => (
                    <li
                      key={a.id}
                      className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm"
                    >
                      <div className="font-semibold">{a.name}</div>
                      <div className="text-xs text-[var(--fs-ink-muted)]">{a.evidence.join(' · ')}</div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1 text-xs text-[var(--fs-ink-muted)]">No additional un-tagged matches inferred.</p>
              )}
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--fs-ink-muted)]">
                Precautionary / &ldquo;May Contain&rdquo; ({analysis.allergens.precautionary.length})
              </h3>
              {analysis.allergens.precautionary.length > 0 ? (
                <ul className="mt-2 space-y-2">
                  {analysis.allergens.precautionary.map((a) => (
                    <li
                      key={a.id}
                      className="rounded-lg border border-[var(--fs-border)] bg-[var(--fs-surface-2)] p-3 text-sm"
                    >
                      <div className="font-semibold">{a.name}</div>
                      <div className="text-xs text-[var(--fs-ink-muted)]">{a.evidence.join(' · ')}</div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1 text-xs text-[var(--fs-ink-muted)]">
                  No precautionary traces recorded (PAL statements are often missing in crowd-sourced entries).
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Additives */}
      <section className="fs-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold">Additives &amp; Regulatory Status (GB FSA / NI / EFSA)</h2>
          <Link href="/additives" className="text-xs font-medium text-[var(--fs-accent)] hover:underline">
            Browse Additive Register
          </Link>
        </div>

        {analysis.additives.length > 0 ? (
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {analysis.additives.map((add) => (
              <div
                key={add.code}
                className="fs-surface-2 rounded-xl p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-bold">
                    {add.slug ? (
                      <Link href={`/additives/${add.slug}`} className="hover:text-[var(--fs-accent)] hover:underline">
                        {add.code} — {add.name}
                      </Link>
                    ) : (
                      <span>{add.code} — {add.name}</span>
                    )}
                  </div>
                  <EvidenceBadge level={add.evidenceClassification} />
                </div>
                <div className="mt-1 text-xs capitalize text-[var(--fs-ink-muted)]">
                  Function class: {add.category.replace(/_/g, ' ')} · GB: {add.gbStatus}
                </div>
                <div className="mt-1 text-xs text-[var(--fs-ink-muted)]">
                  EFSA Reference: {add.efsaAdiLabel}
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[var(--fs-ink)]">
                  {add.scientificSummary}
                </p>
                {add.allergenNote && (
                  <p className="mt-2 text-xs font-medium text-[var(--fs-amber)]">{add.allergenNote}</p>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-3 text-sm text-[var(--fs-ink-muted)]">
            {product.ingredientsText
              ? 'No declared E-number food additives detected in the available ingredient record.'
              : 'Insufficient ingredient data to determine whether additives are present.'}
          </p>
        )}
      </section>

      {/* Contaminants & Laboratory Data */}
      <section className="fs-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <FlaskConical className="h-5 w-5 text-[var(--fs-accent)]" />
            <span>Heavy Metals, Microplastics &amp; Contaminants</span>
          </h2>
          <Link href="/research" className="text-xs font-medium text-[var(--fs-accent)] hover:underline">
            View General Contaminant Research
          </Link>
        </div>

        <div className="mt-3 rounded-xl border border-[var(--fs-border)] bg-[var(--fs-surface-2)] p-4">
          <div className="font-semibold">{contaminants.message}</div>
          <p className="mt-1 text-xs text-[var(--fs-ink-muted)]">
            A product barcode or ingredient list cannot reveal batch-level concentrations of lead, cadmium,
            mercury, arsenic, microplastics, mycotoxins, or pesticide residues. FoodScope never extrapolates
            general scientific research onto an untested product.
          </p>
        </div>
      </section>

      {/* Comparable Alternatives */}
      <section className="fs-card p-6">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <Sparkles className="h-5 w-5 text-[var(--fs-accent)]" />
          <span>Comparable Product Alternatives</span>
        </h2>
        {alternatives.length > 0 ? (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {alternatives.map((alt) => (
              <Link
                key={alt.barcode}
                href={`/product/${alt.barcode}`}
                className="fs-surface-2 flex flex-col justify-between rounded-xl p-4 hover:border-[var(--fs-accent)]"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] text-[var(--fs-ink-muted)]">
                      {alt.barcode}
                    </span>
                    <span className="rounded-md bg-[var(--fs-accent-soft)] px-2 py-0.5 text-xs font-bold text-[var(--fs-accent)]">
                      {alt.overallScore !== null ? `${alt.overallScore}/100` : 'Partial'}
                    </span>
                  </div>
                  <div className="mt-2 font-semibold line-clamp-2">{alt.productName}</div>
                  <div className="text-xs text-[var(--fs-ink-muted)]">{alt.brands ?? 'Unknown brand'}</div>
                  <ul className="mt-3 space-y-1 text-xs text-[var(--fs-ink-muted)]">
                    {alt.reasons.map((r) => (
                      <li key={r}>• {r}</li>
                    ))}
                  </ul>
                </div>
                <div className="mt-3 text-xs font-semibold text-[var(--fs-accent)]">
                  Inspect product →
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <p className="mt-3 text-sm text-[var(--fs-ink-muted)]">
            No verified comparable alternatives found in the same category with sufficient data right now.
          </p>
        )}
      </section>

      {/* Label Discrepancy Checker & Contribution with Consent */}
      {product.barcode !== 'manual-ocr' && (
        <section className="grid gap-6 lg:grid-cols-2 no-print">
          <div className="fs-card p-6">
            <h2 className="flex items-center gap-2 text-base font-bold">
              <FileWarning className="h-4 w-4 text-[var(--fs-amber)]" />
              <span>Label Discrepancy Check</span>
            </h2>
            <p className="mt-1 text-xs text-[var(--fs-ink-muted)]">
              Paste or type the ingredients printed on your physical packet to compare against the
              Open Food Facts database record.
            </p>
            <textarea
              rows={3}
              value={discrepancyInput}
              onChange={(e) => setDiscrepancyInput(e.target.value)}
              placeholder="Paste physical packet ingredients text..."
              className="mt-3 w-full rounded-xl border border-[var(--fs-border)] bg-[var(--fs-surface-2)] p-3 text-sm fs-focus"
            />
            <button
              type="button"
              onClick={handleRunDiscrepancy}
              className="mt-2 rounded-lg border border-[var(--fs-border)] bg-[var(--fs-surface-2)] px-3.5 py-2 text-xs font-semibold hover:border-[var(--fs-accent)] fs-focus"
            >
              Compare Against Database
            </button>

            {discrepancyResult && (
              <div className="mt-3 rounded-lg border border-[var(--fs-border)] bg-[var(--fs-surface-2)] p-3 text-xs">
                {discrepancyResult.hasDiscrepancy ? (
                  <ul className="space-y-1 text-[var(--fs-amber)]">
                    {discrepancyResult.differences.map((d) => (
                      <li key={d}>• {d}</li>
                    ))}
                  </ul>
                ) : (
                  <span className="text-[var(--fs-accent)]">
                    No ingredient token discrepancies detected.
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="fs-card p-6">
            <h2 className="flex items-center gap-2 text-base font-bold">
              <Info className="h-4 w-4 text-[var(--fs-accent)]" />
              <span>Sources, Attribution &amp; Data Contribution</span>
            </h2>
            <ul className="mt-3 space-y-1.5 text-xs text-[var(--fs-ink-muted)]">
              <li>Provider: Open Food Facts ({product.source.licence})</li>
              <li>Retrieved: {new Date(product.source.retrievedAt).toLocaleString()}</li>
              <li>Missing fields: {product.source.missingFields.length > 0 ? product.source.missingFields.join(', ') : 'None'}</li>
            </ul>
            <div className="mt-4 flex flex-wrap gap-2">
              <a
                href={product.source.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--fs-border)] bg-[var(--fs-surface-2)] px-3 py-2 text-xs font-semibold hover:border-[var(--fs-accent)]"
              >
                <span>View on Open Food Facts</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <button
                type="button"
                onClick={() => setShowContributeConsent((v) => !v)}
                className="rounded-lg border border-[var(--fs-border)] bg-[var(--fs-surface-2)] px-3 py-2 text-xs font-semibold hover:border-[var(--fs-accent)]"
              >
                Suggest Product Correction
              </button>
            </div>

            {showContributeConsent && (
              <div className="mt-3 rounded-xl border border-[var(--fs-border)] bg-[var(--fs-surface-2)] p-3.5 text-xs">
                <p className="text-[var(--fs-ink-muted)]">
                  FoodScope never submits edits or photos automatically. Submitting a correction opens
                  Open Food Facts under their ODbL open-data terms.
                </p>
                <label className="mt-2 flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={consentChecked}
                    onChange={(e) => setConsentChecked(e.target.checked)}
                  />
                  <span>I understand and want to contribute on Open Food Facts</span>
                </label>
                {consentChecked && (
                  <a
                    href={`https://world.openfoodfacts.org/cgi/product.pl?type=edit&code=${encodeURIComponent(product.barcode)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-flex items-center gap-1 font-semibold text-[var(--fs-accent)] hover:underline"
                  >
                    <span>Open Open Food Facts Editor</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
