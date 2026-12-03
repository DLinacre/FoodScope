import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-24 text-center sm:px-6">
      <p className="text-xs font-semibold uppercase tracking-widest text-emerald-400">
        404 — Not Found
      </p>
      <h1 className="mt-3 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
        Page or record not found
      </h1>
      <p className="mt-4 text-sm leading-relaxed text-muted">
        The requested FoodScope page, ingredient entry, or additive record does not exist. You can
        scan or enter a barcode, or browse our verified additive and ingredient reference indexes.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link
          href="/scan"
          className="rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
        >
          Open Scanner
        </Link>
        <Link
          href="/additives"
          className="rounded-xl border border-border bg-surface px-5 py-2.5 text-sm font-semibold text-foreground transition hover:border-emerald-500/50"
        >
          Additives Index
        </Link>
        <Link
          href="/"
          className="rounded-xl border border-border bg-surface px-5 py-2.5 text-sm font-semibold text-foreground transition hover:border-emerald-500/50"
        >
          Home
        </Link>
      </div>
    </div>
  );
}
