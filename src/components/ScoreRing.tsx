'use client';

interface ScoreRingProps {
  score: number | null;
  calculable: boolean;
  bandLabel: string | null;
  confidence: 'high' | 'medium' | 'low' | 'insufficient';
}

export function ScoreRing({ score, calculable, bandLabel, confidence }: ScoreRingProps) {
  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  const pct = calculable && score !== null ? Math.max(0, Math.min(100, score)) : 0;
  const dashOffset = circumference - (pct / 100) * circumference;

  let strokeColor = '#64748b';
  if (calculable && score !== null) {
    if (score >= 75) strokeColor = '#34d399';
    else if (score >= 55) strokeColor = '#a3e635';
    else if (score >= 35) strokeColor = '#f59e0b';
    else strokeColor = '#f87171';
  }

  return (
    <div className="flex items-center gap-5">
      <div className="relative flex h-32 w-32 shrink-0 items-center justify-center">
        <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" aria-hidden="true">
          <circle
            cx="60"
            cy="60"
            r={radius}
            fill="none"
            stroke="var(--fs-border)"
            strokeWidth="10"
          />
          {calculable && score !== null && (
            <circle
              cx="60"
              cy="60"
              r={radius}
              fill="none"
              stroke={strokeColor}
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
            />
          )}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          {calculable && score !== null ? (
            <>
              <span className="text-3xl font-extrabold tracking-tight">{score}</span>
              <span className="text-[11px] font-medium text-[var(--fs-ink-muted)]">/ 100</span>
            </>
          ) : (
            <span className="px-2 text-xs font-semibold text-[var(--fs-ink-muted)]">
              Insufficient Data
            </span>
          )}
        </div>
      </div>

      <div>
        <div className="text-xs font-bold uppercase tracking-wider text-[var(--fs-ink-muted)]">
          FoodScope Score v1.0.0
        </div>
        <div className="mt-1 text-lg font-bold">
          {calculable && bandLabel
            ? bandLabel
            : 'Insufficient data for a reliable FoodScope Score.'}
        </div>
        <div className="mt-2 flex flex-wrap gap-2 text-xs">
          <span className="rounded-md border border-[var(--fs-border)] bg-[var(--fs-surface-2)] px-2.5 py-1 text-[var(--fs-ink-muted)]">
            Confidence: <strong className="text-[var(--fs-ink)] capitalize">{confidence}</strong>
          </span>
        </div>
      </div>
    </div>
  );
}
