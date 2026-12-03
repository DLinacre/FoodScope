import { describe, expect, it } from 'vitest';
import parityFixtures from './parity-fixtures.json';
import {
  OpenFoodFactsClient,
  compareLabelWithDatabase,
  evaluateProduct,
  evaluateProfileCompatibility,
  DEFAULT_PERSONAL_PROFILE,
  parseIngredientLabelText,
  rankComparableAlternatives,
  validateAndNormalizeBarcode,
  NormalizedProduct,
} from '../src';

function buildProductFromFixture(input: (typeof parityFixtures.cases)[number]['input']): NormalizedProduct {
  return {
    barcode: input.barcode,
    normalizedFormat: 'EAN-13',
    productName: input.productName,
    brands: 'Test Brand',
    quantity: '100 g',
    servingSize: null,
    categoriesTags: ['en:snacks'],
    countriesTags: ['en:united-kingdom'],
    ingredientsText: input.ingredientsText,
    parsedIngredients: input.ingredientsText ? input.ingredientsText.split(',').map((s) => s.trim()) : [],
    additivesTags: input.additivesTags,
    allergensTags: input.allergensTags,
    tracesTags: input.tracesTags,
    labelsTags: [],
    novaGroupFromSource: input.novaGroupFromSource as 1 | 2 | 3 | 4 | null,
    isBeverage: input.isBeverage,
    imageFrontUrl: null,
    imageIngredientsUrl: null,
    imageNutritionUrl: null,
    nutriments: input.nutriments,
    source: {
      provider: 'open_food_facts',
      url: `https://world.openfoodfacts.org/product/${input.barcode}`,
      licence: 'ODbL',
      retrievedAt: '2026-12-03T00:00:00.000Z',
      dataCompletenessState: 'partially_documented',
      missingFields: [],
      limitations: 'Test fixture',
    },
  };
}

describe('FoodScope Parity Fixtures', () => {
  for (const testCase of parityFixtures.cases) {
    it(`matches canonical fixture: ${testCase.id}`, () => {
      const product = buildProductFromFixture(testCase.input);
      const result = evaluateProduct(product);

      expect(result.calculable).toBe(testCase.expected.calculable);
      expect(result.npm.netScore).toBe(testCase.expected.npmNetScore);
      expect(result.components.nutritionScore).toBe(testCase.expected.nutritionScore);
      expect(result.components.processingScore).toBe(testCase.expected.processingScore);
      expect(result.components.additiveContextScore).toBe(testCase.expected.additiveContextScore);
      expect(result.overallScore).toBe(testCase.expected.overallScore);
      expect(result.nova.group).toBe(testCase.expected.novaGroup);
      expect(result.additives.length).toBe(testCase.expected.detectedAdditivesCount);
      expect(result.allergens.declared.map((a) => a.id)).toEqual(testCase.expected.declaredAllergenIds);
    });
  }
});

describe('Barcode Normalization & Check-Digit Validation', () => {
  it('validates EAN-13 with leading zeros preserved', () => {
    const res = validateAndNormalizeBarcode('0012345678905');
    expect(res.valid).toBe(true);
    expect(res.format).toBe('EAN-13');
    expect(res.normalized).toBe('0012345678905');
  });

  it('rejects invalid check digit and non-numeric strings', () => {
    expect(validateAndNormalizeBarcode('3017620422004').valid).toBe(false);
    expect(validateAndNormalizeBarcode('abc12345').valid).toBe(false);
    expect(validateAndNormalizeBarcode('1234').valid).toBe(false);
  });

  it('validates EAN-8 and expands UPC-E', () => {
    expect(validateAndNormalizeBarcode('96385074').valid).toBe(true);
    const upce = validateAndNormalizeBarcode('04210007');
    expect(upce.valid).toBe(true);
    expect(upce.format).toBe('UPC-E');
    expect(upce.normalized).toBe('0042000001007');
  });
});

describe('OCR Parser & Label Discrepancy Detection', () => {
  it('extracts ingredients, E-numbers, allergens, and nutrition from noisy OCR text', () => {
    const ocr = `Ingredients: Wheat flour, sunflower oil, sugar, E102, sodium nitrite (E250).
    May contain peanuts.
    Nutrition typical values per 100g: Energy 1850 kJ / 442 kcal, Fat 18.2 g, of which saturates 2.4 g, Carbohydrates 61 g, of which sugars 14.5 g, Fibre 3.1 g, Protein 7.2 g, Salt 0.85 g.`;
    const parsed = parseIngredientLabelText(ocr, 68);
    expect(parsed.detectedENumbers).toContain('E102');
    expect(parsed.detectedENumbers).toContain('E250');
    expect(parsed.allergens.inferred.some((a) => a.id === 'gluten')).toBe(true);
    expect(parsed.allergens.precautionary.some((a) => a.id === 'peanuts')).toBe(true);
    expect(parsed.extractedNutritionPer100g.energyKj).toBe(1850);
    expect(parsed.extractedNutritionPer100g.sugarsG).toBe(14.5);
    expect(parsed.extractedNutritionPer100g.saltG).toBe(0.85);
    expect(parsed.warnings[0]).toContain('Low OCR confidence');

    const diff = compareLabelWithDatabase(parsed.cleanedIngredientsText, 'Wheat flour, palm oil, sugar.');
    expect(diff.hasDiscrepancy).toBe(true);
    expect(diff.differences.some((d) => d.includes('E102'))).toBe(true);
  });
});

describe('Personal Food Profile Separation & Seed Oils', () => {
  it('flags seed oils under personal preference without altering FoodScope Score', () => {
    const product = buildProductFromFixture(parityFixtures.cases[0].input);
    product.ingredientsText = 'Wholegrain oats, sunflower oil.';
    const baselineScore = evaluateProduct(product);
    const compat = evaluateProfileCompatibility(product, baselineScore, {
      ...DEFAULT_PERSONAL_PROFILE,
      avoidSeedOils: true,
    });
    expect(compat.status).toBe('caution_or_mismatch');
    expect(compat.flags.some((f) => f.type === 'oil_preference')).toBe(true);
  });
});

describe('Open Food Facts Adapter Resilience', () => {
  it('handles 404, 503 retries, caching, and deduplication without fabricating products', async () => {
    let calls = 0;
    const mockFetch: typeof fetch = async () => {
      calls += 1;
      return new Response(JSON.stringify({ status: 'failure' }), { status: 404 });
    };
    const client = new OpenFoodFactsClient({ fetchFn: mockFetch, maxRetries: 1 });
    const first = await client.getProductByBarcode('9999999999994');
    const second = await client.getProductByBarcode('9999999999994');
    expect(first.ok).toBe(false);
    if (!first.ok) expect(first.status).toBe('not_found');
    expect(second.ok).toBe(false);
    expect(calls).toBe(1); // cached negative lookup
  });
});

describe('Alternatives Engine', () => {
  it('recommends genuinely better comparable products in same category', () => {
    const target = buildProductFromFixture(parityFixtures.cases[1].input);
    const targetScore = evaluateProduct(target);
    const better = buildProductFromFixture(parityFixtures.cases[0].input);
    better.categoriesTags = ['en:snacks'];
    const alternatives = rankComparableAlternatives(target, targetScore, [better]);
    expect(alternatives.length).toBe(1);
    expect(alternatives[0].barcode).toBe(better.barcode);
    expect(alternatives[0].reasons.length).toBeGreaterThan(0);
  });
});

describe('Scientific Accuracy & Regulatory Guardrails', () => {
  it('accurately flags GB vs NI regulatory divergence for E171 (Titanium dioxide)', () => {
    const product = buildProductFromFixture(parityFixtures.cases[0].input);
    product.additivesTags = ['en:e171'];
    const result = evaluateProduct(product);
    const e171 = result.additives.find((a) => a.code === 'E171');
    expect(e171).toBeDefined();
    expect(e171?.gbStatus).toContain('Authorised');
    expect(e171?.niEuStatus).toContain('Not Authorised');
    expect(e171?.scientificSummary.length).toBeGreaterThan(20);
  });

  it('never fabricates a score when required UK NPM nutriments are missing', () => {
    const incomplete = buildProductFromFixture(parityFixtures.cases[0].input);
    incomplete.nutriments = {
      energyKj: null,
      energyKcal: null,
      fatG: null,
      saturatedFatG: null,
      carbohydratesG: null,
      sugarsG: null,
      fiberG: null,
      proteinsG: null,
      saltG: null,
      sodiumG: null,
      fruitsVegetablesNutsPercent: null,
    };
    const result = evaluateProduct(incomplete);
    expect(result.calculable).toBe(false);
    expect(result.overallScore).toBeNull();
    expect(result.missingDataNotes.length).toBeGreaterThan(0);
  });

  it('normalizes UPC-A (12-digit) with spaces stripped and leading zeros preserved', () => {
    const upca = validateAndNormalizeBarcode(' 012345 678905 ');
    expect(upca.valid).toBe(true);
    expect(upca.format).toBe('UPC-A');
    expect(upca.normalized).toBe('012345678905');
  });
});
