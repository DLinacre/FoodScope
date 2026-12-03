import ingredientsDataset from '../data/ingredients-intelligence.json';
import contaminantsDataset from '../data/contaminants-research.json';
import sourcesDataset from '../data/sources-manifest.json';
import {
  ContaminantResearchRecord,
  IngredientIntelligenceRecord,
} from './types';

const INGREDIENTS = ingredientsDataset.ingredients as IngredientIntelligenceRecord[];
const CONTAMINANTS = contaminantsDataset.contaminants as ContaminantResearchRecord[];

export function getAllIngredients(): IngredientIntelligenceRecord[] {
  return INGREDIENTS;
}

export function getIngredientBySlug(slug: string): IngredientIntelligenceRecord | undefined {
  return INGREDIENTS.find((i) => i.slug.toLowerCase() === slug.trim().toLowerCase());
}

export function searchIngredients(query: string, group?: string): IngredientIntelligenceRecord[] {
  const q = query.trim().toLowerCase();
  return INGREDIENTS.filter((item) => {
    if (group && group !== 'all' && item.group.toLowerCase() !== group.toLowerCase()) {
      return false;
    }
    if (!q) return true;
    return (
      item.name.toLowerCase().includes(q) ||
      item.scientificName.toLowerCase().includes(q) ||
      item.group.toLowerCase().includes(q) ||
      (item.eNumber?.toLowerCase().includes(q) ?? false) ||
      item.commonAliases.some((a) => a.toLowerCase().includes(q)) ||
      item.plainEnglish.toLowerCase().includes(q)
    );
  });
}

export function matchIngredientsInText(
  ingredientsText: string | null,
): IngredientIntelligenceRecord[] {
  if (!ingredientsText) return [];
  const lower = ingredientsText.toLowerCase();
  return INGREDIENTS.filter((item) => {
    if (lower.includes(item.name.toLowerCase())) return true;
    if (item.eNumber && lower.includes(item.eNumber.toLowerCase())) return true;
    return item.commonAliases.some((alias) => lower.includes(alias.toLowerCase()));
  });
}

export function getAllContaminantsResearch(): ContaminantResearchRecord[] {
  return CONTAMINANTS;
}

export function getContaminantsPolicy() {
  return {
    productSpecificDefaultMessage: contaminantsDataset.productSpecificDefaultMessage,
    policy: contaminantsDataset.policy,
    lastReviewed: contaminantsDataset.lastReviewed,
  };
}

export function getSourcesManifest() {
  return sourcesDataset;
}
