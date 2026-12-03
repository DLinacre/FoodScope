import type { Metadata } from 'next';
import Link from 'next/link';
import { Download, ExternalLink, ShieldAlert, Smartphone } from 'lucide-react';
import { APP_VERSION } from '@/lib/site-config';

export const metadata: Metadata = {
  title: 'Download Android App (APK) & Web PWA',
  description:
    'Download the native LIN4CRE FoodScope Android application or install the Progressive Web App.',
};

export default function DownloadPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-extrabold tracking-tight">Download LIN4CRE FoodScope</h1>
      <p className="mt-2 text-sm text-[var(--fs-ink-muted)]">
        Application ID: <code className="text-[var(--fs-accent)]">site.lin4cre.foodscope</code> ·
        Current Version: <strong>v{APP_VERSION}</strong> · Minimum Android: 6.0 (API 23) · Target SDK:
        Android 16 (API 36).
      </p>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <section className="fs-card flex flex-col justify-between p-6">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--fs-accent)]">
              <Smartphone className="h-4 w-4" />
              <span>Native Android APK &amp; AAB</span>
            </div>
            <h2 className="mt-2 text-xl font-bold">FoodScope Android v{APP_VERSION}</h2>
            <p className="mt-2 text-sm text-[var(--fs-ink-muted)]">
              Native Kotlin + Jetpack Compose app with CameraX live barcode scanning, bundled ML Kit
              barcode &amp; OCR models (no first-run model download delay), Room offline caching,
              in-app GitHub Releases update checker with SHA-256 verification, and local-first backup/restore.
            </p>

            <div className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-200">
              <div className="flex items-center gap-1.5 font-bold">
                <ShieldAlert className="h-4 w-4" />
                <span>Release Signing &amp; Update Policy</span>
              </div>
              <p className="mt-1">
                Production updates require a signed release APK (<code className="font-mono">site.lin4cre.foodscope</code>)
                verified against <code className="font-mono">SHA256SUMS.txt</code>. Test builds (<code className="font-mono">.debug</code>)
                use a separate package ID and will not overwrite production data.
              </p>
            </div>
          </div>

          <div className="mt-6 flex flex-col gap-2.5">
            <a
              href="https://github.com/DLinacre/FoodScope/releases/latest"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--fs-accent)] px-4 py-3 text-sm font-semibold text-black hover:opacity-90"
            >
              <Download className="h-4 w-4" />
              <span>Download Latest Release from GitHub</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <a
              href="https://github.com/DLinacre/FoodScope/releases"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--fs-border)] bg-[var(--fs-surface-2)] px-4 py-2.5 text-xs font-semibold hover:border-[var(--fs-accent)]"
            >
              <span>Browse All Releases &amp; SHA-256 Checksums</span>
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
              the web scanner shell and offline reference pages directly from your browser and prompts
              automatically when a new deployment is ready:
            </p>
            <ol className="mt-4 space-y-2 text-xs text-[var(--fs-ink-muted)]">
              <li>1. Open FoodScope in Chrome, Edge, or Safari.</li>
              <li>2. Choose <strong>Install App</strong> (desktop address bar) or <strong>Add to Home Screen</strong> (mobile menu).</li>
              <li>3. Cached static reference pages remain available offline; live API lookups never serve stale cached responses as live data.</li>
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
