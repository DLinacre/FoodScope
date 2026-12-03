import Link from 'next/link';
import {
  Camera,
  Database,
  FileSearch,
  FlaskConical,
  Lock,
  Scale,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import {
  getAllAdditives,
  getAllContaminantsResearch,
  getAllIngredients,
} from '@foodscope/core';
import { BarcodeQuickLookup } from '@/components/BarcodeQuickLookup';
import { EvidenceBadge } from '@/components/EvidenceBadge';
import { APP_VERSION } from '@/lib/site-config';

export default function HomePage() {
  const featuredIngredients = getAllIngredients().slice(0, 3);
  const featuredAdditives = getAllAdditives().slice(0, 4);
  const researchCount = getAllContaminantsResearch().length;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
      {/* Hero */}
      <section className="grid gap-10 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-7">
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--fs-border)] bg-[var(--fs-surface)] px-3.5 py-1 text-xs font-semibold text-[var(--fs-accent)]">
            <span>LIN4CRE FoodScope v{APP_VERSION}</span>
            <span className="text-[var(--fs-ink-muted)]">·</span>
            <span className="text-[var(--fs-ink-muted)]">Free · Open Methodology</span>
          </div>

          <h1 className="mt-5 text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-[3.25rem] lg:leading-[1.1]">
            Understand what is actually inside the food you buy.
          </h1>

          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--fs-ink-muted)] sm:text-lg">
            Scan any product barcode or photograph an ingredients label. FoodScope combines{' '}
            <strong className="text-[var(--fs-ink)]">Open Food Facts</strong>,{' '}
            <strong className="text-[var(--fs-ink)]">UK Food Standards Agency</strong> registers, and{' '}
            <strong className="text-[var(--fs-ink)]">EFSA OpenFoodTox</strong> hazard assessments to
            deliver traceable nutrition, NOVA processing, additive, and UK 14-allergen analysis—without
            paywalls or fabricated scores.
          </p>

          <div className="mt-7">
            <BarcodeQuickLookup />
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/scan"
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--fs-surface-2)] border border-[var(--fs-border)] px-4 py-2.5 text-sm font-semibold hover:border-[var(--fs-accent)]"
            >
              <Camera className="h-4 w-4 text-[var(--fs-accent)]" />
              <span>Open Camera &amp; Label OCR Scanner</span>
            </Link>
            <Link
              href="/download"
              className="inline-flex items-center gap-2 rounded-xl border border-[var(--fs-border)] bg-[var(--fs-surface)] px-4 py-2.5 text-sm font-semibold hover:border-[var(--fs-accent)]"
            >
              <Smartphone className="h-4 w-4 text-[var(--fs-accent)]" />
              <span>Get Native Android App (APK)</span>
            </Link>
          </div>
        </div>

        {/* Visual methodology card */}
        <div className="lg:col-span-5">
          <div className="fs-card p-6">
            <div className="flex items-center justify-between border-b border-[var(--fs-border)] pb-4">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-[var(--fs-accent)]">
                  FoodScope Score v1.0.0
                </div>
                <div className="mt-0.5 text-lg font-bold">Transparent 100-Point Model</div>
              </div>
              <Link
                href="/methodology"
                className="text-xs font-semibold text-[var(--fs-accent)] hover:underline"
              >
                Full Spec →
              </Link>
            </div>

            <div className="mt-4 space-y-3">
              <div className="fs-surface-2 rounded-xl p-3.5">
                <div className="flex items-center justify-between text-sm font-semibold">
                  <span>1. Nutritional Quality (UK NPM)</span>
                  <span className="font-mono text-[var(--fs-accent)]">0 – 70 pts</span>
                </div>
                <p className="mt-1 text-xs text-[var(--fs-ink-muted)]">
                  Deterministic mapping from UK Food Standards Agency Nutrient Profiling net points
                  (energy, saturated fat, sugars, salt vs. fibre, protein, fruit/veg/nuts).
                </p>
              </div>

              <div className="fs-surface-2 rounded-xl p-3.5">
                <div className="flex items-center justify-between text-sm font-semibold">
                  <span>2. Industrial Processing (NOVA 1–4)</span>
                  <span className="font-mono text-[var(--fs-accent)]">0 – 20 pts</span>
                </div>
                <p className="mt-1 text-xs text-[var(--fs-ink-muted)]">
                  Distinguishes minimally processed whole foods from ultra-processed industrial
                  formulations based on ingredient markers—never ingredient count alone.
                </p>
              </div>

              <div className="fs-surface-2 rounded-xl p-3.5">
                <div className="flex items-center justify-between text-sm font-semibold">
                  <span>3. Regulatory &amp; Additive Context</span>
                  <span className="font-mono text-[var(--fs-accent)]">0 – 10 pts</span>
                </div>
                <p className="mt-1 text-xs text-[var(--fs-ink-muted)]">
                  Distinguishes benign vitamins/acids (E300, E330) from additives with mandatory UK
                  child-attention warnings, nitrites, or EFSA ADI cautions.
                </p>
              </div>
            </div>

            <div className="mt-4 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
              <strong>Honesty guarantee:</strong> Missing nutrition or ingredient fields never get
              fabricated. Incomplete records display{' '}
              <em>&ldquo;Insufficient data for a reliable FoodScope Score.&rdquo;</em>
            </div>
          </div>
        </div>
      </section>

      {/* Core Capabilities */}
      <section className="mt-16">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Built for Accuracy, Not Fearmongering</h2>
            <p className="mt-1 text-sm text-[var(--fs-ink-muted)]">
              Every conclusion traces back to the underlying product record, legislation, or peer-reviewed assessment.
            </p>
          </div>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            {
              icon: FileSearch,
              title: 'Plain-English Ingredient Intelligence',
              body: 'Translates E-numbers, modified starches, emulsifiers, sweeteners, and seed oils into clear explanations with regulatory status.',
              href: '/ingredients',
              cta: 'Browse ingredients',
            },
            {
              icon: ShieldCheck,
              title: '14 UK Allergen Separation',
              body: 'Explicitly separates declared allergen tags, ingredient text matches, and precautionary ("may contain") statements without ever promising allergen-free safety.',
              href: '/scan',
              cta: 'Test allergen check',
            },
            {
              icon: Scale,
              title: 'GB vs. Northern Ireland Divergence',
              body: 'Captures UK FSA Regulated Products Register status alongside EU/NI rules—such as titanium dioxide (E171) withdrawal in NI/EU vs. GB.',
              href: '/additives',
              cta: 'Explore additive register',
            },
            {
              icon: FlaskConical,
              title: 'Evidence-Strict Contaminant Policy',
              body: `Covers ${researchCount} EFSA contaminant briefs (lead, cadmium, mercury, arsenic, microplastics, mycotoxins) while refusing to invent batch lab claims.`,
              href: '/research',
              cta: 'Read research library',
            },
            {
              icon: Database,
              title: 'Comparable Real Alternatives',
              body: 'Finds genuine category peers with lower sugar, lower salt, lower saturated fat, or less industrial processing and explains every recommendation.',
              href: '/compare',
              cta: 'Compare products',
            },
            {
              icon: Lock,
              title: 'Local-First Privacy',
              body: 'No account required. Scan history, favourites, allergy filters, and personal seed-oil preferences stay on your device with JSON backup/restore.',
              href: '/privacy',
              cta: 'Read privacy commitment',
            },
          ].map((card) => (
            <div key={card.title} className="fs-card flex flex-col justify-between p-5">
              <div>
                <card.icon className="h-5 w-5 text-[var(--fs-accent)]" />
                <h3 className="mt-3 text-base font-bold">{card.title}</h3>
                <p className="mt-2 text-sm text-[var(--fs-ink-muted)]">{card.body}</p>
              </div>
              <Link
                href={card.href}
                className="mt-4 inline-flex text-xs font-semibold text-[var(--fs-accent)] hover:underline"
              >
                {card.cta} →
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* Real Ingredient & Additive Intelligence Preview */}
      <section className="mt-16 grid gap-6 lg:grid-cols-2">
        <div className="fs-card p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold">Ingredient Intelligence Preview</h2>
            <Link href="/ingredients" className="text-xs font-semibold text-[var(--fs-accent)] hover:underline">
              View all →
            </Link>
          </div>
          <div className="mt-4 space-y-3">
            {featuredIngredients.map((item) => (
              <Link
                key={item.slug}
                href={`/ingredients/${item.slug}`}
                className="fs-surface-2 block rounded-xl p-4 hover:border-[var(--fs-accent)]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold">{item.name}</span>
                  <EvidenceBadge level={item.evidenceQuality} />
                </div>
                <p className="mt-1.5 text-xs text-[var(--fs-ink-muted)] line-clamp-2">
                  {item.plainEnglish}
                </p>
              </Link>
            ))}
          </div>
        </div>

        <div className="fs-card p-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold">UK FSA &amp; EFSA Additive Preview</h2>
            <Link href="/additives" className="text-xs font-semibold text-[var(--fs-accent)] hover:underline">
              View register →
            </Link>
          </div>
          <div className="mt-4 space-y-3">
            {featuredAdditives.map((add) => (
              <Link
                key={add.slug}
                href={`/additives/${add.slug}`}
                className="fs-surface-2 block rounded-xl p-4 hover:border-[var(--fs-accent)]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold">
                    {add.eNumber} · {add.name}
                  </span>
                  <span className="text-xs text-[var(--fs-accent)]">{add.gbStatus}</span>
                </div>
                <p className="mt-1 text-xs text-[var(--fs-ink-muted)]">
                  EFSA: {add.efsaAdiLabel}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Data Source Transparency & Native Android CTA */}
      <section className="mt-16 grid gap-6 lg:grid-cols-2">
        <div className="fs-card p-6">
          <h2 className="text-lg font-bold">Open Data Transparency</h2>
          <p className="mt-2 text-sm text-[var(--fs-ink-muted)]">
            FoodScope combines real datasets under open licences and shares identical scoring logic
            between TypeScript (Web) and Kotlin (Android) via canonical JSON parity fixtures.
          </p>
          <ul className="mt-4 space-y-2 text-xs text-[var(--fs-ink-muted)]">
            <li>• Open Food Facts API v3 &amp; Search-a-licious (ODbL v1.0 / DbCL / CC BY-SA)</li>
            <li>• UK Food Standards Agency Regulated Products Register (OGL v3.0)</li>
            <li>• EFSA OpenFoodTox 3.0 Chemical Hazards Database (CC BY 4.0)</li>
            <li>• UK Nutrient Profiling Model &amp; 14 Regulated Allergens Guidance (OGL v3.0)</li>
          </ul>
          <Link
            href="/sources"
            className="mt-4 inline-flex text-xs font-semibold text-[var(--fs-accent)] hover:underline"
          >
            Inspect datasets, rate limits &amp; licences →
          </Link>
        </div>

        <div className="fs-card flex flex-col justify-between p-6">
          <div>
            <h2 className="text-lg font-bold">Native Android App &amp; Web PWA</h2>
            <p className="mt-2 text-sm text-[var(--fs-ink-muted)]">
              Built with Kotlin, Jetpack Compose, CameraX, on-device ML Kit barcode &amp; text
              recognition, and Room offline caching for Android 6.0 (API 23) through Android 16 (API 36).
            </p>
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/download"
              className="rounded-xl bg-[var(--fs-accent)] px-4 py-2.5 text-sm font-semibold text-black hover:opacity-90"
            >
              Download Android APK (v{APP_VERSION})
            </Link>
            <Link
              href="/scan"
              className="rounded-xl border border-[var(--fs-border)] bg-[var(--fs-surface-2)] px-4 py-2.5 text-sm font-semibold hover:border-[var(--fs-accent)]"
            >
              Launch Web Scanner
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
