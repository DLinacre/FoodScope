import methodology from '../methodology/scoring-v1.json';
import { resolveAdditives } from './additives';
import { detectOilsInIngredients, evaluateAllergens } from './allergens';
import { classifyNovaProcessing } from './nova';
import {
  FoodScopeScoreResult,
  NormalizedProduct,
  NutrientProfilingResult,
  NutrimentValuesPer100g,
} from './types';

function scoreThresholdsAscending(value: number, thresholds: number[]): number {
  let points = 0;
  for (const threshold of thresholds) {
    if (value > threshold) {
      points += 1;
    } else {
      break;
    }
  }
  return points;
}

export function calculateUkNutrientProfiling(
  nutriments: NutrimentValuesPer100g,
  isBeverage: boolean,
): NutrientProfilingResult {
  const missing: string[] = [];

  const energyKj =
    nutriments.energyKj ??
    (nutriments.energyKcal !== null ? Number((nutriments.energyKcal * 4.184).toFixed(1)) : null);
  const sodiumMg =
    nutriments.sodiumG !== null
      ? nutriments.sodiumG * 1000
      : nutriments.saltG !== null
        ? (nutriments.saltG / 2.5) * 1000
        : null;

  if (energyKj === null) missing.push('energy');
  if (nutriments.saturatedFatG === null) missing.push('saturated fat');
  if (nutriments.sugarsG === null) missing.push('sugars');
  if (sodiumMg === null) missing.push('salt / sodium');
  if (nutriments.proteinsG === null) missing.push('protein');

  if (missing.length > 0) {
    return {
      calculable: false,
      modelName: methodology.nutrientModel.name,
      aPoints: null,
      cPoints: null,
      netScore: null,
      isLessHealthy: null,
      missingRequiredNutrients: missing,
      notes: [`Missing required nutrition fields per 100g: ${missing.join(', ')}.`],
    };
  }

  const aThresholds = methodology.nutrientModel.aPointsThresholds;
  const cThresholds = methodology.nutrientModel.cPointsThresholds;

  const energyPts = scoreThresholdsAscending(energyKj!, aThresholds.energyKj);
  const satFatPts = scoreThresholdsAscending(nutriments.saturatedFatG!, aThresholds.saturatedFatG);
  const sugarsPts = scoreThresholdsAscending(nutriments.sugarsG!, aThresholds.sugarsG);
  const sodiumPts = scoreThresholdsAscending(sodiumMg!, aThresholds.sodiumMg);
  const aTotal = energyPts + satFatPts + sugarsPts + sodiumPts;

  const notes: string[] = [];

  let fvnPts = 0;
  if (nutriments.fruitsVegetablesNutsPercent !== null) {
    for (const band of cThresholds.fvnPercent) {
      if (nutriments.fruitsVegetablesNutsPercent > band.minExclusive) {
        fvnPts = band.points;
        break;
      }
    }
  } else {
    notes.push('Fruit, vegetable & nut percentage not declared; 0 FVN points awarded.');
  }

  let fiberPts = 0;
  if (nutriments.fiberG !== null) {
    fiberPts = scoreThresholdsAscending(nutriments.fiberG, cThresholds.fiberAoacG);
  } else {
    notes.push('Dietary fibre not declared on record; 0 fibre points awarded.');
  }

  const rawProteinPts = scoreThresholdsAscending(nutriments.proteinsG!, cThresholds.proteinsG);
  const proteinApplied =
    aTotal < methodology.nutrientModel.proteinCutoffAPoints ||
    fvnPts >= methodology.nutrientModel.proteinRequiresFvnPoints;

  if (!proteinApplied && rawProteinPts > 0) {
    notes.push(
      'UK NPM protein cap applied: A-points ≥ 11 without 5 fruit/veg/nut points, so protein points are excluded.',
    );
  }

  const cTotal = fvnPts + fiberPts + (proteinApplied ? rawProteinPts : 0);
  const netScore = aTotal - cTotal;
  const threshold = isBeverage
    ? methodology.nutrientModel.drinkLessHealthyThreshold
    : methodology.nutrientModel.foodLessHealthyThreshold;

  return {
    calculable: true,
    modelName: methodology.nutrientModel.name,
    aPoints: {
      energy: energyPts,
      saturatedFat: satFatPts,
      sugars: sugarsPts,
      sodium: sodiumPts,
      total: aTotal,
    },
    cPoints: {
      fruitsVegetablesNuts: fvnPts,
      fiber: fiberPts,
      protein: proteinApplied ? rawProteinPts : 0,
      proteinApplied,
      total: cTotal,
    },
    netScore,
    isLessHealthy: netScore >= threshold,
    missingRequiredNutrients: [],
    notes,
  };
}

export function evaluateProduct(product: NormalizedProduct): FoodScopeScoreResult {
  const npm = calculateUkNutrientProfiling(product.nutriments, product.isBeverage);
  const additives = resolveAdditives(product.additivesTags, product.ingredientsText);
  const allergens = evaluateAllergens({
    allergensTags: product.allergensTags,
    tracesTags: product.tracesTags,
    ingredientsText: product.ingredientsText,
  });
  const oils = detectOilsInIngredients(product.ingredientsText);
  const nova = classifyNovaProcessing({
    novaGroupFromSource: product.novaGroupFromSource,
    ingredientsText: product.ingredientsText,
    parsedIngredients: product.parsedIngredients,
    additives,
  });

  const hasIngredientContext =
    Boolean(product.ingredientsText && product.ingredientsText.trim().length > 0) ||
    nova.group !== null;

  let nutritionScore: number | null = null;
  if (npm.calculable && npm.netScore !== null) {
    const minNet = methodology.nutrientModel.netScoreRange.min;
    const maxNet = methodology.nutrientModel.netScoreRange.max;
    const clamped = Math.min(maxNet, Math.max(minNet, npm.netScore));
    const ratio = (maxNet - clamped) / (maxNet - minNet);
    nutritionScore = Math.round(ratio * methodology.weights.nutritionMax);
  }

  const novaMap = methodology.novaProcessingPoints as Record<string, number>;
  const processingScore =
    nova.group !== null ? (novaMap[String(nova.group)] ?? null) : null;

  let additiveContextScore: number | null = null;
  if (hasIngredientContext) {
    let deductions = 0;
    const dedMap = methodology.additiveContextDeductions as Record<string, number>;
    for (const additive of additives) {
      deductions += dedMap[additive.scoringTier] ?? 0;
    }
    additiveContextScore = Math.max(0, methodology.weights.additiveContextMax - deductions);
  }

  const calculable =
    nutritionScore !== null &&
    processingScore !== null &&
    additiveContextScore !== null;

  const overallScore = calculable
    ? Math.max(
        0,
        Math.min(100, nutritionScore! + processingScore! + additiveContextScore!),
      )
    : null;

  const band =
    overallScore !== null
      ? (methodology.scoreBands.find(
          (b) => overallScore >= b.min && overallScore <= b.max,
        ) ?? null)
      : null;

  const positives: string[] = [];
  const concerns: string[] = [];
  const missingDataNotes: string[] = [...npm.notes];

  if (!hasIngredientContext) {
    missingDataNotes.push('Ingredients list and NOVA processing group are missing from this record.');
  }
  if (product.source.missingFields.length > 0) {
    missingDataNotes.push(`Missing source fields: ${product.source.missingFields.join(', ')}.`);
  }

  if (npm.calculable) {
    if (product.nutriments.sugarsG !== null && product.nutriments.sugarsG <= 5) {
      positives.push(`Low sugar (${product.nutriments.sugarsG.toFixed(1)} g per 100g).`);
    } else if (product.nutriments.sugarsG !== null && product.nutriments.sugarsG > 22.5) {
      concerns.push(`High sugar (${product.nutriments.sugarsG.toFixed(1)} g per 100g).`);
    }

    if (product.nutriments.saturatedFatG !== null && product.nutriments.saturatedFatG <= 1.5) {
      positives.push(`Low saturated fat (${product.nutriments.saturatedFatG.toFixed(1)} g per 100g).`);
    } else if (product.nutriments.saturatedFatG !== null && product.nutriments.saturatedFatG > 5) {
      concerns.push(`High saturated fat (${product.nutriments.saturatedFatG.toFixed(1)} g per 100g).`);
    }

    if (product.nutriments.saltG !== null && product.nutriments.saltG <= 0.3) {
      positives.push(`Low salt (${product.nutriments.saltG.toFixed(2)} g per 100g).`);
    } else if (product.nutriments.saltG !== null && product.nutriments.saltG > 1.5) {
      concerns.push(`High salt (${product.nutriments.saltG.toFixed(2)} g per 100g).`);
    }

    if (product.nutriments.fiberG !== null && product.nutriments.fiberG >= 6) {
      positives.push(`High dietary fibre (${product.nutriments.fiberG.toFixed(1)} g per 100g).`);
    }
    if (product.nutriments.proteinsG !== null && product.nutriments.proteinsG >= 10) {
      positives.push(`Source of protein (${product.nutriments.proteinsG.toFixed(1)} g per 100g).`);
    }
  }

  if (nova.group === 1) {
    positives.push('Minimally processed (NOVA Group 1).');
  } else if (nova.group === 4) {
    concerns.push('Ultra-processed formulation (NOVA Group 4).');
  }

  const flaggedAdditives = additives.filter(
    (a) => a.scoringTier === 'high_regulatory_note' || a.scoringTier === 'moderate_scientific_note',
  );
  if (hasIngredientContext && additives.length === 0) {
    positives.push('No declared food additives (E-numbers) identified.');
  }
  for (const flagged of flaggedAdditives) {
    concerns.push(`${flagged.code} (${flagged.name}): ${flagged.gbStatus}; EFSA: ${flagged.efsaAdiLabel}.`);
  }

  let confidence: FoodScopeScoreResult['confidence'] = 'insufficient';
  if (calculable) {
    if (
      product.nutriments.fiberG !== null &&
      product.nutriments.fruitsVegetablesNutsPercent !== null &&
      Boolean(product.ingredientsText)
    ) {
      confidence = 'high';
    } else if (Boolean(product.ingredientsText)) {
      confidence = 'medium';
    } else {
      confidence = 'low';
    }
  } else if (npm.calculable) {
    confidence = 'low';
  }

  return {
    methodologyId: methodology.methodologyId,
    methodologyVersion: methodology.methodologyVersion,
    calculable,
    statusMessage: calculable
      ? `FoodScope Score ${overallScore}/100 (${band?.label ?? 'Evaluated'})`
      : 'Insufficient data for a reliable FoodScope Score.',
    overallScore,
    band: band ? { id: band.id, label: band.label } : null,
    confidence,
    dataCompleteness: product.source.dataCompletenessState,
    components: {
      nutritionScore,
      nutritionMax: methodology.weights.nutritionMax,
      processingScore,
      processingMax: methodology.weights.processingMax,
      additiveContextScore,
      additiveContextMax: methodology.weights.additiveContextMax,
    },
    npm,
    nova,
    additives,
    allergens,
    oils,
    positives,
    concerns,
    missingDataNotes,
    disclaimer: methodology.disclaimer,
  };
}
