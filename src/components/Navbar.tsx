'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Menu, Moon, ScanBarcode, Sun, X } from 'lucide-react';

const NAV_LINKS = [
  { href: '/scan', label: 'Scanner' },
  { href: '/ingredients', label: 'Ingredients' },
  { href: '/additives', label: 'Additives' },
  { href: '/research', label: 'Research' },
  { href: '/compare', label: 'Compare' },
  { href: '/methodology', label: 'Methodology' },
];

export function Navbar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isLight, setIsLight] = useState(false);

  useEffect(() => {
    const id = window.setTimeout(() => {
      const saved = window.localStorage.getItem('foodscope_theme');
      if (saved === 'light') {
        document.documentElement.classList.add('light');
        setIsLight(true);
      }
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  const toggleTheme = () => {
    const next = !isLight;
    setIsLight(next);
    if (next) {
      document.documentElement.classList.add('light');
      window.localStorage.setItem('foodscope_theme', 'light');
    } else {
      document.documentElement.classList.remove('light');
      window.localStorage.setItem('foodscope_theme', 'dark');
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--fs-border)] bg-[var(--fs-bg)]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-3 fs-focus rounded-lg">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.svg" alt="" width={36} height={36} className="rounded-lg" />
          <div className="leading-tight">
            <span className="block text-[10px] font-bold uppercase tracking-[0.22em] text-[var(--fs-accent)]">
              LIN4CRE
            </span>
            <span className="block text-base font-bold tracking-tight">FoodScope</span>
          </div>
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
          {NAV_LINKS.map((link) => {
            const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded-lg px-3 py-2 text-sm font-medium transition-colors fs-focus ${
                  active
                    ? 'bg-[var(--fs-accent-soft)] text-[var(--fs-accent)]'
                    : 'text-[var(--fs-ink-muted)] hover:bg-[var(--fs-surface-2)] hover:text-[var(--fs-ink)]'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isLight ? 'Switch to dark mode' : 'Switch to light mode'}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--fs-border)] bg-[var(--fs-surface)] text-[var(--fs-ink-muted)] hover:text-[var(--fs-ink)] fs-focus"
          >
            {isLight ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </button>

          <Link
            href="/download"
            className="hidden sm:inline-flex items-center rounded-lg border border-[var(--fs-border)] bg-[var(--fs-surface)] px-3.5 py-2 text-sm font-semibold hover:border-[var(--fs-accent)] fs-focus"
          >
            Android App
          </Link>

          <Link
            href="/scan"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--fs-accent)] px-3.5 py-2 text-sm font-semibold text-black hover:opacity-90 fs-focus"
          >
            <ScanBarcode className="h-4 w-4" />
            <span>Scan</span>
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-[var(--fs-border)] md:hidden fs-focus"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="border-t border-[var(--fs-border)] bg-[var(--fs-surface)] px-4 py-3 md:hidden"
        >
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-[var(--fs-ink)] hover:bg-[var(--fs-surface-2)]"
              >
                {link.label}
              </Link>
            ))}
            <Link
              href="/download"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2.5 text-sm font-medium text-[var(--fs-accent)] hover:bg-[var(--fs-surface-2)]"
            >
              Download Android APK
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
