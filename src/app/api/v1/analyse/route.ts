import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import {
  compareLabelWithDatabase,
  defaultOffClient,
  evaluateProduct,
  NormalizedProduct,
  parseIngredientLabelText,
} from '@foodscope/core';

const nutrimentsSchema = z
  .object({
    energyKj: z.number().nonnegative().nullable().optional(),
    energyKcal: z.number().nonnegative().nullable().optional(),
    fatG: z.number().nonnegative().nullable().optional(),
    saturatedFatG: z.number().nonnegative().nullable().optional(),
    carbohydratesG: z.number().nonnegative().nullable().optional(),
    sugarsG: z.number().nonnegative().nullable().optional(),
    fiberG: z.number().nonnegative().nullable().optional(),
    proteinsG: z.number().nonnegative().nullable().optional(),
    saltG: z.number().nonnegative().nullable().optional(),
    sodiumG: z.number().nonnegative().nullable().optional(),
    fruitsVegetablesNutsPercent: z.number().min(0).max(100).nullable().optional(),
  })
  .optional();

const analyseRequestSchema = z.object({
  productName: z.string().max(180).optional(),
  ingredientsText: z.string().max(8000).optional(),
  rawOcrText: z.string().max(12000).optional(),
  ocrConfidence: z.number().min(0).max(100).nullable().optional(),
  isBeverage: z.boolean().optional(),
  compareAgainstBarcode: z.string().max(20).optional(),
  nutriments: nutrimentsSchema,
});

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: 'invalid_json', message: 'Request body must be valid JSON.' },
      { status: 400 },
    );
  }

  const parsed = analyseRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: 'validation_error',
        message: 'Invalid analysis request payload.',
        issues: parsed.error.issues,
      },
      { status: 400 },
    );
  }

  const data = parsed.data;
  const sourceText = data.ingredientsText?.trim() || data.rawOcrText?.trim() || '';
  if (!sourceText && !data.nutriments) {
    return NextResponse.json(
      {
        error: 'empty_input',
        message: 'Provide ingredientsText, rawOcrText, or nutriments per 100g to analyse.',
      },
      { status: 400 },
    );
  }

  const ocrParsed = parseIngredientLabelText(
    data.rawOcrText ?? sourceText,
    data.ocrConfidence ?? null,
  );
  const finalIngredients = data.ingredientsText?.trim() || ocrParsed.cleanedIngredientsText || null;

  const n = data.nutriments ?? {};
  const ext = ocrParsed.extractedNutritionPer100g;

  const energyKj = n.energyKj ?? ext.energyKj ?? null;
  const energyKcal = n.energyKcal ?? ext.energyKcal ?? null;

  const normalizedProduct: NormalizedProduct = {
    barcode: 'manual-ocr',
    normalizedFormat: 'MANUAL',
    productName: data.productName?.trim() || 'Scanned Ingredient Label',
    brands: null,
    quantity: null,
    servingSize: null,
    categoriesTags: [],
    countriesTags: [],
    ingredientsText: finalIngredients,
    parsedIngredients: ocrParsed.parsedIngredients,
    additivesTags: ocrParsed.detectedENumbers.map((e) => `en:${e.toLowerCase()}`),
    allergensTags: [],
    tracesTags: [],
    labelsTags: [],
    novaGroupFromSource: null,
    isBeverage: Boolean(data.isBeverage),
    imageFrontUrl: null,
    imageIngredientsUrl: null,
    imageNutritionUrl: null,
    nutriments: {
      energyKj: energyKj ?? (energyKcal !== null ? Math.round(energyKcal * 4.184) : null),
      energyKcal: energyKcal ?? (energyKj !== null ? Math.round(energyKj / 4.184) : null),
      fatG: n.fatG ?? ext.fatG ?? null,
      saturatedFatG: n.saturatedFatG ?? ext.saturatedFatG ?? null,
      carbohydratesG: n.carbohydratesG ?? ext.carbohydratesG ?? null,
      sugarsG: n.sugarsG ?? ext.sugarsG ?? null,
      fiberG: n.fiberG ?? ext.fiberG ?? null,
      proteinsG: n.proteinsG ?? ext.proteinsG ?? null,
      saltG: n.saltG ?? ext.saltG ?? null,
      sodiumG: n.sodiumG ?? null,
      fruitsVegetablesNutsPercent: n.fruitsVegetablesNutsPercent ?? null,
    },
    source: {
      provider: 'manual_ocr',
      url: 'local://manual-label-analysis',
      licence: 'User-supplied packaging input',
      retrievedAt: new Date().toISOString(),
      dataCompletenessState: finalIngredients && energyKj !== null ? 'partially_documented' : 'poorly_documented',
      missingFields: [],
      limitations: 'Analysed from user-supplied or OCR-extracted text. Always confirm against physical packaging.',
    },
  };

  const analysis = evaluateProduct(normalizedProduct);

  let discrepancyComparison: {
    barcode: string;
    hasDiscrepancy: boolean;
    differences: string[];
  } | null = null;

  if (data.compareAgainstBarcode && /^\d{8,14}$/.test(data.compareAgainstBarcode.trim())) {
    const dbProduct = await defaultOffClient.getProductByBarcode(data.compareAgainstBarcode.trim());
    if (dbProduct.ok && finalIngredients) {
      const diff = compareLabelWithDatabase(finalIngredients, dbProduct.product.ingredientsText);
      discrepancyComparison = {
        barcode: dbProduct.product.barcode,
        ...diff,
      };
    }
  }

  return NextResponse.json({
    ocrParsed,
    product: normalizedProduct,
    analysis,
    discrepancyComparison,
  });
}
