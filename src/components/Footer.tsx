import Link from 'next/link';
import { APP_VERSION } from '@/lib/site-config';

export function Footer() {
  return (
    <footer className="mt-16 border-t border-[var(--fs-border)] bg-[var(--fs-surface)]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <div className="flex items-center gap-2.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo.svg" alt="" width={30} height={30} className="rounded-md" />
              <span className="font-bold tracking-tight">LIN4CRE FoodScope</span>
            </div>
            <p className="mt-3 text-sm text-[var(--fs-ink-muted)]">
              Free, open-methodology food scanner and ingredient intelligence for Android and the web.
              No paywalls, no accounts, no tracking.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--fs-ink-muted)]">
              Product
            </h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li><Link href="/scan" className="hover:text-[var(--fs-accent)]">Web Barcode &amp; OCR Scanner</Link></li>
              <li><Link href="/compare" className="hover:text-[var(--fs-accent)]">Compare Products</Link></li>
              <li><Link href="/download" className="hover:text-[var(--fs-accent)]">Android App (APK)</Link></li>
              <li><Link href="/changelog" className="hover:text-[var(--fs-accent)]">Changelog (v{APP_VERSION})</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--fs-ink-muted)]">
              Intelligence
            </h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li><Link href="/ingredients" className="hover:text-[var(--fs-accent)]">Ingredient Library</Link></li>
              <li><Link href="/additives" className="hover:text-[var(--fs-accent)]">UK FSA &amp; EFSA Additives</Link></li>
              <li><Link href="/research" className="hover:text-[var(--fs-accent)]">Contaminants &amp; Research</Link></li>
              <li><Link href="/methodology" className="hover:text-[var(--fs-accent)]">Scoring Methodology</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--fs-ink-muted)]">
              Transparency &amp; Legal
            </h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li><Link href="/sources" className="hover:text-[var(--fs-accent)]">Data Sources &amp; Licences</Link></li>
              <li><Link href="/privacy" className="hover:text-[var(--fs-accent)]">Privacy Policy</Link></li>
              <li><Link href="/terms" className="hover:text-[var(--fs-accent)]">Terms &amp; Disclaimer</Link></li>
              <li><Link href="/support" className="hover:text-[var(--fs-accent)]">Voluntary Support</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-[var(--fs-border)] pt-6 text-xs text-[var(--fs-ink-muted)] sm:flex-row sm:items-center sm:justify-between">
          <p>
            Product records from Open Food Facts (ODbL v1.0 / DbCL v1.0). UK regulatory data under OGL v3.0.
            EFSA OpenFoodTox under CC BY 4.0. Informational use only — not medical advice.
          </p>
          <a
            href="https://github.com/DLinacre/FoodScope"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-[var(--fs-accent)] hover:underline"
          >
            GitHub: DLinacre/FoodScope
          </a>
        </div>
      </div>
    </footer>
  );
}
