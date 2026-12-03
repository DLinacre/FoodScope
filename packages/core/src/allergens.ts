import methodology from '../methodology/scoring-v1.json';
import { AllergenAssessment, AllergenMatch, DetectedOil } from './types';

const UK_ALLERGENS = methodology.ukAllergens;
const SEED_AND_VEGETABLE_OILS = methodology.seedAndVegetableOils;

function normalizeTag(tag: string): string {
  return tag.trim().toLowerCase();
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function containsWholeKeyword(text: string, keyword: string): boolean {
  const regex = new RegExp(`\\b${escapeRegex(keyword.toLowerCase())}\\b`, 'i');
  return regex.test(text);
}

export function getUkAllergensList() {
  return UK_ALLERGENS;
}

export function evaluateAllergens(params: {
  allergensTags: string[];
  tracesTags: string[];
  ingredientsText: string | null;
}): AllergenAssessment {
  const declaredTags = new Set(params.allergensTags.map(normalizeTag));
  const traceTags = new Set(params.tracesTags.map(normalizeTag));
  const text = (params.ingredientsText ?? '').toLowerCase();

  // Extract explicit precautionary "may contain ..." clauses from ingredientsText if present
  const mayContainMatch = text.match(/may contain[:\s]+([^.;]+)/i);
  const mayContainSegment = mayContainMatch ? mayContainMatch[1] : '';
  const mainIngredientsSegment = mayContainMatch
    ? text.slice(0, mayContainMatch.index)
    : text;

  const hasData =
    declaredTags.size > 0 ||
    traceTags.size > 0 ||
    Boolean(params.ingredientsText && params.ingredientsText.trim().length > 0);

  const declared: AllergenMatch[] = [];
  const precautionary: AllergenMatch[] = [];
  const inferred: AllergenMatch[] = [];

  for (const allergen of UK_ALLERGENS) {
    const isDeclaredTag = declaredTags.has(allergen.offTag.toLowerCase());
    const isTraceTag = traceTags.has(allergen.offTag.toLowerCase());
    const matchedKeywordsInMain = allergen.keywords.filter((kw) =>
      containsWholeKeyword(mainIngredientsSegment, kw),
    );
    const matchedKeywordsInPal = allergen.keywords.filter((kw) =>
      containsWholeKeyword(mayContainSegment, kw),
    );

    if (isDeclaredTag) {
      const evidence = [`Declared source allergen tag (${allergen.offTag})`];
      if (matchedKeywordsInMain.length > 0) {
        evidence.push(`Ingredient text match: ${matchedKeywordsInMain.join(', ')}`);
      }
      declared.push({
        id: allergen.id,
        name: allergen.name,
        status: 'declared',
        evidence,
      });
      continue;
    }

    if (matchedKeywordsInMain.length > 0) {
      inferred.push({
        id: allergen.id,
        name: allergen.name,
        status: 'inferred_from_ingredients',
        evidence: [`Inferred from ingredients text: ${matchedKeywordsInMain.join(', ')}`],
      });
    }

    if (isTraceTag || matchedKeywordsInPal.length > 0) {
      const evidence: string[] = [];
      if (isTraceTag) evidence.push(`Declared trace tag (${allergen.offTag})`);
      if (matchedKeywordsInPal.length > 0) {
        evidence.push(`Precautionary statement match: ${matchedKeywordsInPal.join(', ')}`);
      }
      precautionary.push({
        id: allergen.id,
        name: allergen.name,
        status: 'precautionary_pal',
        evidence,
      });
    }
  }

  const disclaimer = hasData
    ? 'Absence of a listed allergen does NOT guarantee a product is allergen-free. Crowd-sourced databases may omit precautionary ("may contain") statements or recipe changes. Always read the physical label.'
    : 'No allergen or ingredient data is available for this product record. Cannot confirm allergen status—always check physical product packaging.';

  return {
    hasIngredientsOrAllergenData: hasData,
    declared,
    precautionary,
    inferred,
    disclaimer,
  };
}

export function detectOilsInIngredients(ingredientsText: string | null): DetectedOil[] {
  if (!ingredientsText) return [];
  const lower = ingredientsText.toLowerCase();
  const detected: DetectedOil[] = [];

  for (const oil of SEED_AND_VEGETABLE_OILS) {
    const hit = oil.keywords.find((kw) => containsWholeKeyword(lower, kw));
    if (hit) {
      detected.push({
        id: oil.id,
        name: oil.name,
        isSeedOil: oil.isSeedOil,
        matchedKeyword: hit,
      });
    }
  }

  return detected;
}
