import { EvidenceQuality } from '@foodscope/core';

const LABELS: Record<EvidenceQuality | 'insufficient', { text: string; classes: string }> = {
  established_regulatory: {
    text: 'Established Regulatory',
    classes: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
  },
  strong_scientific: {
    text: 'Strong Scientific Evidence',
    classes: 'border-teal-500/40 bg-teal-500/15 text-teal-300',
  },
  moderate_scientific: {
    text: 'Moderate Scientific Evidence',
    classes: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
  },
  limited_emerging: {
    text: 'Limited / Emerging Evidence',
    classes: 'border-orange-500/40 bg-orange-500/15 text-orange-300',
  },
  insufficient: {
    text: 'Insufficient Evidence',
    classes: 'border-zinc-500/40 bg-zinc-500/15 text-zinc-300',
  },
};

export function EvidenceBadge({
  level,
}: {
  level: EvidenceQuality | 'insufficient';
}) {
  const cfg = LABELS[level] ?? LABELS.insufficient;
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${cfg.classes}`}
    >
      {cfg.text}
    </span>
  );
}
