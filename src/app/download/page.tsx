import type { Metadata } from 'next';
import Link from 'next/link';
import { Download, ExternalLink, ShieldAlert, Smartphone } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Download Android App (APK) & Web PWA',
  description:
    'Download the native LIN4CRE FoodScope Android application (v0.1.0) or install the Progressive Web App.',
};

export default function DownloadPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-extrabold tracking-tight">Download LIN4CRE FoodScope</h1>
      <p className="mt-2 text-sm text-[var(--fs-ink-muted)]">
        Application ID: <code className="text-[var(--fs-accent)]">site.lin4cre.foodscope</code> ·
        Initial Release: <strong>v0.1.0</strong> · Minimum Android: 6.0 (API 23) · Target SDK:
        Android 16 (API 36).
      </p>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <section className="fs-card flex flex-col justify-between p-6">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--fs-accent)]">
              <Smartphone className="h-4 w-4" />
              <span>Native Android APK &amp; AAB</span>
            </div>
            <h2 className="mt-2 text-xl font-bold">FoodScope Android v0.1.0</h2>
            <p className="mt-2 text-sm text-[var(--fs-ink-muted)]">
              Native Kotlin + Jetpack Compose app with CameraX live barcode scanning, bundled ML Kit
              barcode &amp; OCR models (no first-run model download delay), Room offline caching,
              and local-first backup/restore.
            </p>

            <div className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-200">
              <div className="flex items-center gap-1.5 font-bold">
                <ShieldAlert className="h-4 w-4" />
                <span>Release Signing Disclosure</span>
              </div>
              <p className="mt-1">
                Public GitHub CI builds provide a verified <strong>debug / unsigned release APK</strong>{' '}
                and AAB until an owner-controlled release keystore is configured. Android will prompt
                to allow installation from your browser or file manager (&ldquo;Install unknown apps&rdquo;).
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-2.5">
            <a
              href="https://github.com/DLinacre/FoodScope/releases/tag/v0.1.0"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--fs-accent)] px-4 py-3 text-sm font-semibold text-black hover:opacity-90"
            >
              <Download className="h-4 w-4" />
              <span>Download v0.1.0 from GitHub Releases</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <a
              href="https://github.com/DLinacre/FoodScope/actions"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--fs-border)] bg-[var(--fs-surface-2)] px-4 py-2.5 text-xs font-semibold hover:border-[var(--fs-accent)]"
            >
              <span>Inspect CI Build Artefacts on GitHub Actions</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </section>

        <section className="fs-card flex flex-col justify-between p-6">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-[var(--fs-accent)]">
              Browser Progressive Web App (PWA)
            </div>
            <h2 className="mt-2 text-xl font-bold">Install FoodScope Web Shell</h2>
            <p className="mt-2 text-sm text-[var(--fs-ink-muted)]">
              Note: A Progressive Web App is separate from the native Android APK. The PWA installs
              the web scanner shell and offline reference pages directly from your browser:
            </p>
            <ol className="mt-4 space-y-2 text-xs text-[var(--fs-ink-muted)]">
              <li>1. Open FoodScope in Chrome, Edge, or Safari.</li>
              <li>2. Choose <strong>Install App</strong> (desktop address bar) or <strong>Add to Home Screen</strong> (mobile menu).</li>
              <li>3. Cached static reference pages remain available offline; live barcode lookups clearly note when offline.</li>
            </ol>
          </div>

          <div className="mt-6">
            <Link
              href="/scan"
              className="inline-flex w-full items-center justify-center rounded-xl border border-[var(--fs-border)] bg-[var(--fs-surface-2)] px-4 py-3 text-sm font-semibold hover:border-[var(--fs-accent)]"
            >
              Open Web Scanner Now
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
