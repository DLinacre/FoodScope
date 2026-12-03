import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Changelog',
  description: 'Release history for LIN4CRE FoodScope (Web and Native Android).',
};

export default function ChangelogPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-extrabold tracking-tight">Release History &amp; Changelog</h1>
      <p className="mt-2 text-sm text-[var(--fs-ink-muted)]">
        Versioned milestones across the FoodScope shared core, Next.js web app, and Android app.
      </p>

      <article className="fs-card mt-8 p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="rounded-md bg-[var(--fs-accent-soft)] px-3 py-1 font-mono text-sm font-bold text-[var(--fs-accent)]">
            v0.2.0
          </span>
          <span className="text-xs text-[var(--fs-ink-muted)]">2026-12-03</span>
        </div>
        <h2 className="mt-3 text-xl font-bold">Continuous Delivery, PWA Updates &amp; Android Release Updater</h2>
        <ul className="mt-3 space-y-2 text-sm text-[var(--fs-ink-muted)]">
          <li>• Added native Android GitHub Releases update checker (`DLinacre/FoodScope`) with SHA-256 verification, package ID / `versionCode` / certificate checks, WorkManager periodic checks, and safe system-installer handoff.</li>
          <li>• Hardened Android release workflow (`release.yml`) with `apksigner verify` and `aapt2` metadata checks, plus local permanent keystore helper scripts (`scripts/create-android-keystore.ps1`).</li>
          <li>• Upgraded PWA service worker (`foodscope-shell-v2`) with versioned cache cleanup, `SKIP_WAITING` update prompt, and strict offline 503 API boundary.</li>
          <li>• Aligned canonical production URL (`https://foodscope-linacres-projects.vercel.app`) across metadata, Open Graph, sitemap, robots, and Android sharing.</li>
          <li>• Added Dependabot weekly updates, Dependabot patch/minor auto-merge workflow, and `arena/**` auto-PR/auto-merge automation.</li>
        </ul>
      </article>

      <article className="fs-card mt-6 p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="rounded-md bg-[var(--fs-surface-2)] px-3 py-1 font-mono text-sm font-bold text-[var(--fs-ink-muted)]">
            v0.1.0
          </span>
          <span className="text-xs text-[var(--fs-ink-muted)]">2026-12-03</span>
        </div>
        <h2 className="mt-3 text-xl font-bold">Initial Production Foundation</h2>
        <ul className="mt-3 space-y-2 text-sm text-[var(--fs-ink-muted)]">
          <li>• Published canonical FoodScope Score v1.0.0 specification grounded in UK NPM 2004/2005, NOVA 1–4, and FSA/EFSA additive context with TypeScript ↔ Kotlin parity tests.</li>
          <li>• Built Open Food Facts API v3 &amp; Search-a-licious adapter with rate-limit guards, caching, deduplication, and explicit missing-data handling.</li>
          <li>• Added UK 14 allergen evaluator distinguishing declared, inferred, precautionary PAL, and unknown data.</li>
          <li>• Curated UK FSA &amp; EFSA additive register (including GB vs. NI divergence) and plain-English ingredient/seed-oil intelligence library.</li>
          <li>• Built full Next.js 16 App Router website with camera/upload barcode scanning, local Tesseract OCR label analyser, side-by-side comparator, PWA shell, and REST API v1.</li>
          <li>• Built native Android application (`site.lin4cre.foodscope`) with Jetpack Compose, CameraX, bundled ML Kit barcode &amp; text recognition, Room offline cache, and local backup/restore.</li>
        </ul>
      </article>
    </div>
  );
}
