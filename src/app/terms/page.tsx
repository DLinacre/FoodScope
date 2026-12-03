import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Terms of Use & Informational Disclaimer',
  description:
    'Terms of use, informational disclaimer, and open-data attribution for LIN4CRE FoodScope.',
};

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-extrabold tracking-tight">Terms of Use &amp; Disclaimer</h1>
      <p className="mt-2 text-xs text-[var(--fs-ink-muted)]">Last updated: 3 December 2026</p>

      <div className="mt-6 space-y-5 text-sm leading-relaxed text-[var(--fs-ink-muted)]">
        <section className="fs-card p-6">
          <h2 className="text-lg font-bold text-[var(--fs-ink)]">1. Informational Tool — Not Medical Advice</h2>
          <p className="mt-2">
            FoodScope is an informational food-label interpretation tool. FoodScope Scores, NOVA
            classifications, ingredient summaries, and additive monographs are not medical diagnoses,
            nutritional prescriptions, or official government ratings.
          </p>
        </section>

        <section className="fs-card p-6">
          <h2 className="text-lg font-bold text-[var(--fs-ink)]">2. Allergen &amp; Packaging Verification</h2>
          <p className="mt-2">
            Product formulations change frequently and crowd-sourced databases may be incomplete. Never
            rely solely on FoodScope to determine safety for severe food allergies, coeliac disease,
            PKU, or other medical dietary restrictions. Always read the physical packaging and
            manufacturer statements directly.
          </p>
        </section>

        <section className="fs-card p-6">
          <h2 className="text-lg font-bold text-[var(--fs-ink)]">3. Open Source &amp; Data Licences</h2>
          <p className="mt-2">
            FoodScope source code is provided under the MIT Licence. Underlying product data is
            provided by Open Food Facts under ODbL v1.0 / DbCL v1.0 (images CC BY-SA 3.0); UK FSA
            and UK NPM data under the Open Government Licence v3.0; and EFSA OpenFoodTox 3.0 under
            CC BY 4.0.
          </p>
        </section>
      </div>
    </div>
  );
}
