export type EvidenceQuality =
  | 'established_regulatory'
  | 'strong_scientific'
  | 'moderate_scientific'
  | 'limited_emerging'
  | 'insufficient';

export type ScoringTier =
  | 'established_low_concern'
  | 'moderate_scientific_note'
  | 'high_regulatory_note'
  | 'unassessed_in_local_register';

export type AdditiveCategory =
  | 'colour'
  | 'preservative'
  | 'antioxidant'
  | 'acidity_regulator'
  | 'emulsifier'
  | 'stabiliser'
  | 'thickener'
  | 'flavour_enhancer'
  | 'sweetener'
  | 'raising_agent'
  | 'anticaking_agent'
  | 'other';

export interface AdditiveRecord {
  eNumber: string;
  slug: string;
  offTag: string;
  name: string;
  commonAliases: string[];
  category: AdditiveCategory | string;
  functionSummary: string;
  typicalFoods: string[];
  gbStatus: string;
  niEuStatus: string;
  regulatoryNotes: string;
  efsaAdiMgPerKgBwDay: number | null;
  efsaAdiLabel: string;
  evidenceClassification: EvidenceQuality;
  scoringTier: ScoringTier;
  scientificSummary: string;
  allergenNote: string | null;
  dietaryNotes: string;
  sourceUrls: string[];
  lastReviewed: string;
}

export interface IngredientIntelligenceRecord {
  slug: string;
  name: string;
  scientificName: string;
  commonAliases: string[];
  eNumber: string | null;
  group: string;
  isSeedOil: boolean;
  function: string;
  typicalApplications: string[];
  regulatoryStatus: string;
  jurisdiction: string;
  evidenceQuality: EvidenceQuality;
  plainEnglish: string;
  preferenceNote: string | null;
  references: Array<{ title: string; url: string }>;
  lastReviewed: string;
}

export interface ContaminantResearchRecord {
  slug: string;
  name: string;
  category: string;
  efsaReferenceValue: string;
  efsaYear: number;
  regulatoryFramework: string;
  commonDietarySources: string;
  summary: string;
  evidenceClassification: EvidenceQuality;
  sourceName: string;
  sourceUrl: string;
}

export interface NutrimentValuesPer100g {
  energyKj: number | null;
  energyKcal: number | null;
  fatG: number | null;
  saturatedFatG: number | null;
  carbohydratesG: number | null;
  sugarsG: number | null;
  fiberG: number | null;
  proteinsG: number | null;
  saltG: number | null;
  sodiumG: number | null;
  fruitsVegetablesNutsPercent: number | null;
}

export interface NormalizedProduct {
  barcode: string;
  normalizedFormat: string;
  productName: string | null;
  brands: string | null;
  quantity: string | null;
  servingSize: string | null;
  categoriesTags: string[];
  countriesTags: string[];
  ingredientsText: string | null;
  parsedIngredients: string[];
  additivesTags: string[];
  allergensTags: string[];
  tracesTags: string[];
  labelsTags: string[];
  novaGroupFromSource: 1 | 2 | 3 | 4 | null;
  isBeverage: boolean;
  imageFrontUrl: string | null;
  imageIngredientsUrl: string | null;
  imageNutritionUrl: string | null;
  nutriments: NutrimentValuesPer100g;
  source: {
    provider: 'open_food_facts' | 'manual_ocr';
    url: string;
    licence: string;
    retrievedAt: string;
    dataCompletenessState: 'well_documented' | 'partially_documented' | 'poorly_documented';
    missingFields: string[];
    limitations: string;
  };
}

export interface NutrientProfilingResult {
  calculable: boolean;
  modelName: string;
  aPoints: {
    energy: number;
    saturatedFat: number;
    sugars: number;
    sodium: number;
    total: number;
  } | null;
  cPoints: {
    fruitsVegetablesNuts: number;
    fiber: number;
    protein: number;
    proteinApplied: boolean;
    total: number;
  } | null;
  netScore: number | null;
  isLessHealthy: boolean | null;
  missingRequiredNutrients: string[];
  notes: string[];
}

export interface NovaAssessment {
  group: 1 | 2 | 3 | 4 | null;
  label: string;
  source: 'open_food_facts' | 'ingredient_marker_inference' | 'unavailable';
  markersDetected: string[];
  explanation: string;
}

export interface DetectedAdditive {
  code: string;
  name: string;
  slug: string | null;
  category: string;
  scoringTier: ScoringTier;
  gbStatus: string;
  niEuStatus: string;
  efsaAdiLabel: string;
  evidenceClassification: EvidenceQuality | 'insufficient';
  scientificSummary: string;
  allergenNote: string | null;
  dietaryNotes: string | null;
  matchedFrom: 'source_tag' | 'ingredient_text';
}

export interface AllergenMatch {
  id: string;
  name: string;
  status: 'declared' | 'precautionary_pal' | 'inferred_from_ingredients' | 'not_detected_not_guaranteed';
  evidence: string[];
}

export interface AllergenAssessment {
  hasIngredientsOrAllergenData: boolean;
  declared: AllergenMatch[];
  precautionary: AllergenMatch[];
  inferred: AllergenMatch[];
  disclaimer: string;
}

export interface DetectedOil {
  id: string;
  name: string;
  isSeedOil: boolean;
  matchedKeyword: string;
}

export interface FoodScopeScoreResult {
  methodologyId: string;
  methodologyVersion: string;
  calculable: boolean;
  statusMessage: string;
  overallScore: number | null;
  band: {
    id: string;
    label: string;
  } | null;
  confidence: 'high' | 'medium' | 'low' | 'insufficient';
  dataCompleteness: 'well_documented' | 'partially_documented' | 'poorly_documented';
  components: {
    nutritionScore: number | null;
    nutritionMax: number;
    processingScore: number | null;
    processingMax: number;
    additiveContextScore: number | null;
    additiveContextMax: number;
  };
  npm: NutrientProfilingResult;
  nova: NovaAssessment;
  additives: DetectedAdditive[];
  allergens: AllergenAssessment;
  oils: DetectedOil[];
  positives: string[];
  concerns: string[];
  missingDataNotes: string[];
  disclaimer: string;
}

export interface PersonalFoodProfile {
  excludedAllergens: string[];
  excludedIngredients: string[];
  vegetarianOnly: boolean;
  veganOnly: boolean;
  avoidSeedOils: boolean;
  avoidPalmOil: boolean;
  avoidArtificialSweeteners: boolean;
  maxSugarsPer100g: number | null;
  maxSaltPer100g: number | null;
}

export interface ProfileCompatibilityResult {
  status: 'compatible' | 'caution_or_mismatch' | 'cannot_confirm_missing_data';
  headline: string;
  flags: Array<{
    type: 'allergen' | 'dietary' | 'ingredient_exclusion' | 'oil_preference' | 'nutrient_limit' | 'missing_data';
    severity: 'high' | 'medium' | 'info';
    message: string;
  }>;
  safetyNotice: string;
}

export interface ProductAlternativeSuggestion {
  barcode: string;
  productName: string;
  brands: string | null;
  imageFrontUrl: string | null;
  overallScore: number | null;
  novaGroup: 1 | 2 | 3 | 4 | null;
  sugarsG: number | null;
  saltG: number | null;
  saturatedFatG: number | null;
  dataCompleteness: 'well_documented' | 'partially_documented' | 'poorly_documented';
  reasons: string[];
}

export interface ProductAnalysisReport {
  product: NormalizedProduct;
  analysis: FoodScopeScoreResult;
  contaminants: {
    productSpecificReportAvailable: boolean;
    message: string;
    reports: Array<{
      productTested: string;
      batch: string | null;
      substance: string;
      testingDate: string;
      laboratory: string;
      method: string;
      result: string;
      referenceLimit: string | null;
      sourceUrl: string;
    }>;
  };
  alternatives: ProductAlternativeSuggestion[];
}
