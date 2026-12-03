import methodology from '../methodology/scoring-v1.json';
import { DetectedAdditive, NovaAssessment } from './types';

const GROUP_4_MARKERS = methodology.novaMarkers.group4Markers;
const GROUP_4_ADDITIVE_CATEGORIES = new Set(methodology.novaMarkers.group4AdditiveCategories);
const GROUP_3_INDICATORS = methodology.novaMarkers.group3Indicators;

const NOVA_LABELS: Record<1 | 2 | 3 | 4, string> = {
  1: 'NOVA 1 — Unprocessed or minimally processed foods',
  2: 'NOVA 2 — Processed culinary ingredients',
  3: 'NOVA 3 — Processed foods',
  4: 'NOVA 4 — Ultra-processed food and drink products',
};

export function classifyNovaProcessing(params: {
  novaGroupFromSource: 1 | 2 | 3 | 4 | null;
  ingredientsText: string | null;
  parsedIngredients: string[];
  additives: DetectedAdditive[];
}): NovaAssessment {
  const lower = (params.ingredientsText ?? '').toLowerCase();
  const markersDetected: string[] = [];

  for (const marker of GROUP_4_MARKERS) {
    if (lower.includes(marker.toLowerCase())) {
      markersDetected.push(marker);
    }
  }

  for (const additive of params.additives) {
    if (GROUP_4_ADDITIVE_CATEGORIES.has(additive.category)) {
      markersDetected.push(`${additive.code} (${additive.category.replace('_', ' ')})`);
    }
  }

  if (params.novaGroupFromSource !== null) {
    const group = params.novaGroupFromSource;
    const explanation =
      group === 4 && markersDetected.length > 0
        ? `Classified as NOVA Group 4 by Open Food Facts, supported by ultra-processing markers: ${markersDetected.slice(0, 6).join(', ')}.`
        : group === 4
          ? 'Classified as NOVA Group 4 (ultra-processed) by Open Food Facts based on industrial formulation indicators.'
          : group === 3
            ? 'Classified as NOVA Group 3 (processed food) by Open Food Facts — whole foods combined with culinary ingredients such as salt, sugar, oil, or fermentation.'
            : group === 2
              ? 'Classified as NOVA Group 2 (processed culinary ingredient) by Open Food Facts — extracted oils, fats, flours, sugars, or salt.'
              : 'Classified as NOVA Group 1 (unprocessed or minimally processed food) by Open Food Facts.';

    return {
      group,
      label: NOVA_LABELS[group],
      source: 'open_food_facts',
      markersDetected,
      explanation,
    };
  }

  if (!params.ingredientsText || params.ingredientsText.trim().length === 0) {
    return {
      group: null,
      label: 'NOVA Classification Unavailable',
      source: 'unavailable',
      markersDetected: [],
      explanation:
        'Insufficient ingredient data to classify NOVA processing level. FoodScope does not guess processing group without ingredients.',
    };
  }

  if (markersDetected.length > 0) {
    return {
      group: 4,
      label: NOVA_LABELS[4],
      source: 'ingredient_marker_inference',
      markersDetected,
      explanation: `Inferred as NOVA Group 4 because the ingredient list contains markers of industrial ultra-processing (${markersDetected.slice(0, 6).join(', ')}), rather than ingredient count alone.`,
    };
  }

  const ingredientCount = params.parsedIngredients.length;
  const hasGroup3Culinary = GROUP_3_INDICATORS.some((ind) => lower.includes(ind));

  if (ingredientCount <= 1 && !hasGroup3Culinary) {
    return {
      group: 1,
      label: NOVA_LABELS[1],
      source: 'ingredient_marker_inference',
      markersDetected: [],
      explanation:
        'Single minimally processed ingredient with no industrial markers or culinary additives detected.',
    };
  }

  if (ingredientCount === 1 && hasGroup3Culinary) {
    return {
      group: 2,
      label: NOVA_LABELS[2],
      source: 'ingredient_marker_inference',
      markersDetected: [],
      explanation: 'Single extracted culinary ingredient (such as oil, sugar, salt, or flour).',
    };
  }

  return {
    group: 3,
    label: NOVA_LABELS[3],
    source: 'ingredient_marker_inference',
    markersDetected: [],
    explanation:
      'Multiple recognisable culinary ingredients without detected ultra-processing additives or industrial syrup/isolate markers.',
  };
}
