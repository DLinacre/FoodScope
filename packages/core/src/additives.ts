import additivesDataset from '../data/additives-gb-efsa.json';
import { AdditiveRecord, DetectedAdditive } from './types';

const ADDITIVES_LIST = additivesDataset.additives as AdditiveRecord[];

const BY_CODE = new Map<string, AdditiveRecord>();
const BY_SLUG = new Map<string, AdditiveRecord>();

for (const item of ADDITIVES_LIST) {
  BY_CODE.set(normalizeENumberCode(item.eNumber), item);
  BY_SLUG.set(item.slug.toLowerCase(), item);
  if (item.offTag) {
    BY_CODE.set(normalizeENumberCode(item.offTag.replace(/^en:/i, '')), item);
  }
}

export function normalizeENumberCode(raw: string): string {
  const cleaned = raw
    .trim()
    .replace(/^en:/i, '')
    .replace(/\s+/g, '')
    .toUpperCase();
  const match = cleaned.match(/^E(\d{3,4}[A-Z]?)$/);
  if (match) {
    return `E${match[1]}`;
  }
  return cleaned;
}

export function getAllAdditives(): AdditiveRecord[] {
  return ADDITIVES_LIST;
}

export function getAdditiveBySlug(slug: string): AdditiveRecord | undefined {
  return BY_SLUG.get(slug.trim().toLowerCase());
}

export function getAdditiveByCode(code: string): AdditiveRecord | undefined {
  const normalized = normalizeENumberCode(code);
  return BY_CODE.get(normalized) ?? BY_CODE.get(normalized.replace(/[A-Z]$/, ''));
}

export function searchAdditives(query: string, category?: string): AdditiveRecord[] {
  const q = query.trim().toLowerCase();
  return ADDITIVES_LIST.filter((a) => {
    if (category && category !== 'all' && a.category !== category) {
      return false;
    }
    if (!q) return true;
    return (
      a.eNumber.toLowerCase().includes(q) ||
      a.name.toLowerCase().includes(q) ||
      a.commonAliases.some((alias) => alias.toLowerCase().includes(q)) ||
      a.functionSummary.toLowerCase().includes(q)
    );
  });
}

export function extractENumbersFromText(text: string): string[] {
  if (!text) return [];
  const found = new Set<string>();
  const regex = /\bE[\s-]?(\d{3,4}[a-z]?)\b/gi;
  let match: RegExpExecArray | null = regex.exec(text);
  while (match !== null) {
    found.add(normalizeENumberCode(`E${match[1]}`));
    match = regex.exec(text);
  }
  return Array.from(found);
}

export function resolveAdditives(
  additivesTags: string[],
  ingredientsText: string | null,
): DetectedAdditive[] {
  const result = new Map<string, DetectedAdditive>();

  const registerCode = (rawCode: string, matchedFrom: 'source_tag' | 'ingredient_text') => {
    const code = normalizeENumberCode(rawCode);
    if (!/^E\d{3,4}[A-Z]?$/.test(code)) {
      return;
    }
    if (result.has(code)) return;

    const record = getAdditiveByCode(code);
    if (record) {
      result.set(code, {
        code: record.eNumber,
        name: record.name,
        slug: record.slug,
        category: record.category,
        scoringTier: record.scoringTier,
        gbStatus: record.gbStatus,
        niEuStatus: record.niEuStatus,
        efsaAdiLabel: record.efsaAdiLabel,
        evidenceClassification: record.evidenceClassification,
        scientificSummary: record.scientificSummary,
        allergenNote: record.allergenNote,
        dietaryNotes: record.dietaryNotes,
        matchedFrom,
      });
    } else {
      result.set(code, {
        code,
        name: `${code} (not yet detailed in local register)`,
        slug: null,
        category: 'other',
        scoringTier: 'unassessed_in_local_register',
        gbStatus: 'Check UK FSA Regulated Products Register',
        niEuStatus: 'Check EU Food Additives Database',
        efsaAdiLabel: 'Not in bundled subset — check EFSA OpenFoodTox',
        evidenceClassification: 'insufficient',
        scientificSummary:
          'Detected on product record or label, but full monograph is not yet included in the local curated register.',
        allergenNote: null,
        dietaryNotes: null,
        matchedFrom,
      });
    }
  };

  for (const tag of additivesTags) {
    registerCode(tag, 'source_tag');
  }

  if (ingredientsText) {
    for (const code of extractENumbersFromText(ingredientsText)) {
      registerCode(code, 'ingredient_text');
    }
  }

  return Array.from(result.values());
}
