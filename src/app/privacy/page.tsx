import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description:
    'LIN4CRE FoodScope privacy policy: no user accounts, no third-party ad tracking, local-first storage of allergy filters and scan history.',
};

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-extrabold tracking-tight">Privacy Policy</h1>
      <p className="mt-2 text-xs text-[var(--fs-ink-muted)]">Effective date: 3 December 2026 · LIN4CRE FoodScope</p>

      <div className="mt-6 space-y-5 text-sm leading-relaxed text-[var(--fs-ink-muted)]">
        <section className="fs-card p-6">
          <h2 className="text-lg font-bold text-[var(--fs-ink)]">1. No Accounts &amp; No Tracking</h2>
          <p className="mt-2">
            FoodScope requires no account registration, email address, or login. We do not embed
            advertising SDKs, behavioural trackers, or cross-site analytics cookies.
          </p>
        </section>

        <section className="fs-card p-6">
          <h2 className="text-lg font-bold text-[var(--fs-ink)]">2. Local-First Personal Food Profile</h2>
          <p className="mt-2">
            Your allergen selections, vegan/vegetarian filters, seed-oil preferences, scan history,
            and saved favourites are stored locally on your device (Room/DataStore on Android;
            browser localStorage on the web). They are never transmitted to our servers when looking
            up barcodes.
          </p>
        </section>

        <section className="fs-card p-6">
          <h2 className="text-lg font-bold text-[var(--fs-ink)]">3. Camera &amp; Ingredient Label Photos</h2>
          <p className="mt-2">
            Camera access is requested only when you start scanning. Barcode decoding and ingredient
            OCR run on-device (ML Kit on Android; ZXing/Tesseract WASM in your browser). Label
            photographs are never uploaded automatically.
          </p>
        </section>

        <section className="fs-card p-6">
          <h2 className="text-lg font-bold text-[var(--fs-ink)]">4. External Product Lookups</h2>
          <p className="mt-2">
            When you look up a barcode or search for a product, FoodScope queries the public Open Food
            Facts API using the barcode or search text and a descriptive application User-Agent
            without attaching personal user identifiers.
          </p>
        </section>
      </div>
    </div>
  );
}
