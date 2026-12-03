import type { Metadata } from 'next';
import Link from 'next/link';
import { getScoringMethodology } from '@foodscope/core';

export const metadata: Metadata = {
  title: 'Scoring Methodology (v1.0.0)',
  description:
    'Complete specification of the LIN4CRE FoodScope Score v1.0.0: UK Nutrient Profiling Model, NOVA Groups 1–4, additive context, and missing-data rules.',
};

export default function MethodologyPage() {
  const m = getScoringMethodology();

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="inline-flex items-center gap-2 rounded-full border border-[var(--fs-border)] bg-[var(--fs-surface)] px-3 py-1 text-xs font-semibold text-[var(--fs-accent)]">
        Methodology ID: {m.methodologyId} · v{m.methodologyVersion}
      </div>

      <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
        FoodScope Score Methodology
      </h1>
      <p className="mt-2 text-sm text-[var(--fs-ink-muted)]">{m.disclaimer}</p>

      <div className="mt-8 space-y-6">
        <section className="fs-card p-6">
          <h2 className="text-xl font-bold">1. Parity &amp; Reproducibility</h2>
          <p className="mt-2 text-sm leading-relaxed text-[var(--fs-ink-muted)]">
            Both the FoodScope Next.js web application and the native Android Kotlin application
            consume the exact same canonical specification (
            <code className="text-[var(--fs-accent)]">packages/core/methodology/scoring-v1.json</code>
            ) and are verified against shared automated parity fixtures. Scanning a barcode on
            Android or the web always yields the same score.
          </p>
        </section>

        <section className="fs-card p-6">
          <h2 className="text-xl font-bold">2. Missing-Data Honesty Rule</h2>
          <p className="mt-2 text-sm leading-relaxed text-[var(--fs-ink-muted)]">
            A FoodScope Score out of 100 is only calculated when all 5 core per-100g nutrients (
            <strong className="text-[var(--fs-ink)]">
              energy, saturated fat, sugars, salt/sodium, and protein
            </strong>
            ) AND ingredient or NOVA processing context are present. If required nutrition or
            ingredient data is absent, FoodScope never invents defaults and instead reports:
          </p>
          <div className="mt-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-sm font-semibold text-amber-200">
            Insufficient data for a reliable FoodScope Score.
          </div>
        </section>

        <section className="fs-card p-6">
          <h2 className="text-xl font-bold">3. Score Breakdown (0 – 100 Points)</h2>
          <div className="mt-4 space-y-4 text-sm text-[var(--fs-ink-muted)]">
            <div className="fs-surface-2 rounded-xl p-4">
              <h3 className="font-bold text-[var(--fs-ink)]">
                Component A: Nutritional Quality (0 – {m.weights.nutritionMax} points)
              </h3>
              <p className="mt-1">
                Calculated using the <strong>{m.nutrientModel.name}</strong>. &lsquo;A&rsquo; points
                (0–40) penalise energy (kJ), saturated fat, total sugars, and sodium per 100g.
                &lsquo;C&rsquo; points (0–15) credit fruit/vegetables/nuts (%), AOAC dietary fibre, and
                protein (subject to the official UK NPM protein cap: if A-points ≥ 11 and FVN &lt; 5
                points, protein points are not awarded). Net NPM score (−15 to +40) maps linearly to
                70 → 0 points.
              </p>
              <p className="mt-2 text-xs">
                Note: FoodScope applies NPM 2004/2005 because standard retail nutrition panels and Open
                Food Facts publish total sugars rather than free sugars required by the 2018 UK NPM
                technical guidance.
              </p>
            </div>

            <div className="fs-surface-2 rounded-xl p-4">
              <h3 className="font-bold text-[var(--fs-ink)]">
                Component B: Processing Classification — NOVA Groups 1–4 (0 – {m.weights.processingMax} points)
              </h3>
              <ul className="mt-2 space-y-1 text-xs">
                <li>• NOVA Group 1 (Unprocessed / minimally processed): <strong>20 pts</strong></li>
                <li>• NOVA Group 2 (Processed culinary ingredients): <strong>15 pts</strong></li>
                <li>• NOVA Group 3 (Processed foods): <strong>10 pts</strong></li>
                <li>• NOVA Group 4 (Ultra-processed formulations): <strong>0 pts</strong></li>
              </ul>
              <p className="mt-2 text-xs">
                Foods are never labelled NOVA 4 merely because they have many ingredients—only when
                Open Food Facts classification or documented industrial markers (syrups, modified
                starches, protein isolates, cosmetic colourings/sweeteners/emulsifiers) are present.
              </p>
            </div>

            <div className="fs-surface-2 rounded-xl p-4">
              <h3 className="font-bold text-[var(--fs-ink)]">
                Component C: Regulatory &amp; Additive Context (0 – {m.weights.additiveContextMax} points)
              </h3>
              <p className="mt-1">
                Starts at 10 points when ingredients are known. Ordinary vitamins, citric acid, and
                plant gums incur <strong>0 deduction</strong>. Deductions apply only for:
              </p>
              <ul className="mt-2 space-y-1 text-xs">
                <li>
                  • <strong>High regulatory note (−4 pts each, bucket floor 0):</strong> Southampton Six
                  behavioural-warning colours (E102, E104, E110, E122, E124, E129), E171 titanium
                  dioxide (EU-withdrawn / GB under review), E249–E252 nitrites/nitrates.
                </li>
                <li>
                  • <strong>Moderate scientific note (−2 pts each, bucket floor 0):</strong> Additives
                  with tight ADIs, process-contaminant cautions, or active EFSA/WHO reviews (e.g.
                  E210/E211, E320/E321, E407, E433, E950/E951/E955, E150c/d).
                </li>
              </ul>
            </div>
          </div>
        </section>

        <section className="fs-card p-6">
          <h2 className="text-xl font-bold">4. Strict Separation Rules</h2>
          <ul className="mt-3 space-y-2 text-sm text-[var(--fs-ink-muted)]">
            <li>• Allergen warnings (UK 14 allergens) are never blended into the 0–100 health score.</li>
            <li>• Personal dietary filters (seed oils, vegan, vegetarian, custom exclusions) are displayed separately on-device and never penalise objective scores.</li>
            <li>• Heavy metals and microplastics never affect product scores unless verified batch lab testing exists.</li>
          </ul>
          <div className="mt-4">
            <Link href="/api/v1/methodology" className="text-xs font-semibold text-[var(--fs-accent)] hover:underline">
              Inspect raw JSON specification (/api/v1/methodology) →
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
