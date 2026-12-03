import { evaluateProduct } from './scoring';
import {
  FoodScopeScoreResult,
  NormalizedProduct,
  ProductAlternativeSuggestion,
} from './types';

export function rankComparableAlternatives(
  target: NormalizedProduct,
  targetScore: FoodScopeScoreResult,
  candidates: NormalizedProduct[],
  maxResults = 4,
): ProductAlternativeSuggestion[] {
  const targetCategories = new Set(target.categoriesTags);
  const suggestions: Array<{
    item: ProductAlternativeSuggestion;
    rankScore: number;
  }> = [];

  for (const candidate of candidates) {
    if (candidate.barcode === target.barcode) continue;
    if (!candidate.productName) continue;

    const candidateAnalysis = evaluateProduct(candidate);
    const sharedCategories = candidate.categoriesTags.filter((c) => targetCategories.has(c));
    if (targetCategories.size > 0 && sharedCategories.length === 0) {
      continue;
    }

    const reasons: string[] = [];
    let rankScore = sharedCategories.length * 10;

    if (
      candidateAnalysis.overallScore !== null &&
      targetScore.overallScore !== null &&
      candidateAnalysis.overallScore > targetScore.overallScore
    ) {
      const diff = candidateAnalysis.overallScore - targetScore.overallScore;
      reasons.push(`Higher FoodScope Score (+${diff} pts: ${candidateAnalysis.overallScore}/100)`);
      rankScore += diff;
    }

    if (
      candidate.nutriments.sugarsG !== null &&
      target.nutriments.sugarsG !== null &&
      candidate.nutriments.sugarsG < target.nutriments.sugarsG - 1
    ) {
      reasons.push(
        `Lower sugar (${candidate.nutriments.sugarsG.toFixed(1)} g vs ${target.nutriments.sugarsG.toFixed(1)} g/100g)`,
      );
      rankScore += 12;
    }

    if (
      candidate.nutriments.saltG !== null &&
      target.nutriments.saltG !== null &&
      candidate.nutriments.saltG < target.nutriments.saltG - 0.1
    ) {
      reasons.push(
        `Lower salt (${candidate.nutriments.saltG.toFixed(2)} g vs ${target.nutriments.saltG.toFixed(2)} g/100g)`,
      );
      rankScore += 10;
    }

    if (
      candidate.nutriments.saturatedFatG !== null &&
      target.nutriments.saturatedFatG !== null &&
      candidate.nutriments.saturatedFatG < target.nutriments.saturatedFatG - 0.5
    ) {
      reasons.push(
        `Lower saturated fat (${candidate.nutriments.saturatedFatG.toFixed(1)} g vs ${target.nutriments.saturatedFatG.toFixed(1)} g/100g)`,
      );
      rankScore += 10;
    }

    if (
      candidateAnalysis.nova.group !== null &&
      targetScore.nova.group !== null &&
      candidateAnalysis.nova.group < targetScore.nova.group
    ) {
      reasons.push(`Less processed (NOVA ${candidateAnalysis.nova.group} vs NOVA ${targetScore.nova.group})`);
      rankScore += 15;
    }

    if (
      candidateAnalysis.additives.length < targetScore.additives.length &&
      candidate.ingredientsText
    ) {
      reasons.push(
        `Fewer declared additives (${candidateAnalysis.additives.length} vs ${targetScore.additives.length})`,
      );
      rankScore += 8;
    }

    if (reasons.length === 0) {
      if (candidate.source.dataCompletenessState === 'well_documented') {
        reasons.push('Comparable category product with different ingredient profile');
      } else {
        continue;
      }
    }

    if (candidate.source.dataCompletenessState === 'well_documented') {
      rankScore += 6;
    } else if (candidate.source.dataCompletenessState === 'poorly_documented') {
      rankScore -= 8;
    }

    suggestions.push({
      item: {
        barcode: candidate.barcode,
        productName: candidate.productName,
        brands: candidate.brands,
        imageFrontUrl: candidate.imageFrontUrl,
        overallScore: candidateAnalysis.overallScore,
        novaGroup: candidateAnalysis.nova.group,
        sugarsG: candidate.nutriments.sugarsG,
        saltG: candidate.nutriments.saltG,
        saturatedFatG: candidate.nutriments.saturatedFatG,
        dataCompleteness: candidate.source.dataCompletenessState,
        reasons,
      },
      rankScore,
    });
  }

  suggestions.sort((a, b) => b.rankScore - a.rankScore);
  return suggestions.slice(0, maxResults).map((s) => s.item);
}
