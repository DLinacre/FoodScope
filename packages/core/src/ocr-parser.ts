import { extractENumbersFromText } from './additives';
import { evaluateAllergens } from './allergens';
import { AllergenAssessment, NutrimentValuesPer100g } from './types';

export interface OcrParsedLabel {
  rawText: string;
  cleanedIngredientsText: string;
  parsedIngredients: string[];
  detectedENumbers: string[];
  allergens: AllergenAssessment;
  extractedNutritionPer100g: Partial<NutrimentValuesPer100g>;
  warnings: string[];
  discrepanciesVsDatabase?: string[];
}

export function splitIngredientList(text: string): string[] {
  if (!text.trim()) return [];
  const items: string[] = [];
  let current = '';
  let depth = 0;

  for (const ch of text) {
    if (ch === '(' || ch === '[') {
      depth += 1;
      current += ch;
    } else if ((ch === ')' || ch === ']') && depth > 0) {
      depth -= 1;
      current += ch;
    } else if ((ch === ',' || ch === ';') && depth === 0) {
      const trimmed = current.trim();
      if (trimmed) items.push(trimmed);
      current = '';
    } else {
      current += ch;
    }
  }

  const tail = current.trim();
  if (tail) items.push(tail);
  return items;
}

function extractNumberAfterLabel(text: string, patterns: RegExp[]): number | null {
  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match && match[1]) {
      const normalized = Number.parseFloat(match[1].replace(',', '.'));
      if (Number.isFinite(normalized) && normalized >= 0) {
        return normalized;
      }
    }
  }
  return null;
}

export function parseIngredientLabelText(
  rawOcrText: string,
  ocrConfidencePercent?: number | null,
): OcrParsedLabel {
  const normalized = rawOcrText.replace(/\r/g, '\n').replace(/[ \t]+/g, ' ').trim();
  const warnings: string[] = [];

  if (
    ocrConfidencePercent !== undefined &&
    ocrConfidencePercent !== null &&
    ocrConfidencePercent < 75
  ) {
    warnings.push(
      `Low OCR confidence (${Math.round(ocrConfidencePercent)}%). Review and edit the extracted ingredients before trusting this analysis.`,
    );
  } else {
    warnings.push(
      'OCR extraction is automated and may misread blurred or curved packaging text. Please verify against the physical label.',
    );
  }

  // Locate ingredients section
  let ingredientsBlock = normalized;
  const ingMatch = normalized.match(
    /ingredients?\s*:?\s*([\s\S]+?)(?=\n\s*(?:nutrition|nutritional|typical values|energy|allergy advice|for allergens|storage|best before|$))/i,
  );
  if (ingMatch && ingMatch[1]) {
    ingredientsBlock = ingMatch[1].trim();
  }

  const cleanedIngredientsText = ingredientsBlock.replace(/\n+/g, ' ').replace(/\s+/g, ' ').trim();
  const parsedIngredients = splitIngredientList(cleanedIngredientsText);
  const detectedENumbers = extractENumbersFromText(cleanedIngredientsText);

  const allergens = evaluateAllergens({
    allergensTags: [],
    tracesTags: [],
    ingredientsText: normalized,
  });

  const extractedNutritionPer100g: Partial<NutrimentValuesPer100g> = {
    energyKj: extractNumberAfterLabel(normalized, [
      /energy[\s:]*([0-9]+(?:[.,][0-9]+)?)\s*kJ/i,
      /([0-9]{2,4})\s*kJ/i,
    ]),
    energyKcal: extractNumberAfterLabel(normalized, [
      /([0-9]{1,4})\s*kcal/i,
    ]),
    fatG: extractNumberAfterLabel(normalized, [
      /\bfat\b(?!\s*of\s*which)[\s:]*([0-9]+(?:[.,][0-9]+)?)\s*g/i,
    ]),
    saturatedFatG: extractNumberAfterLabel(normalized, [
      /(?:saturates|saturated\s*fat)[\s:]*([0-9]+(?:[.,][0-9]+)?)\s*g/i,
    ]),
    carbohydratesG: extractNumberAfterLabel(normalized, [
      /carbohydrates?[\s:]*([0-9]+(?:[.,][0-9]+)?)\s*g/i,
    ]),
    sugarsG: extractNumberAfterLabel(normalized, [
      /(?:of which\s*)?sugars?[\s:]*([0-9]+(?:[.,][0-9]+)?)\s*g/i,
    ]),
    fiberG: extractNumberAfterLabel(normalized, [
      /(?:fibre|fiber)[\s:]*([0-9]+(?:[.,][0-9]+)?)\s*g/i,
    ]),
    proteinsG: extractNumberAfterLabel(normalized, [
      /proteins?[\s:]*([0-9]+(?:[.,][0-9]+)?)\s*g/i,
    ]),
    saltG: extractNumberAfterLabel(normalized, [
      /\bsalt\b[\s:]*([0-9]+(?:[.,][0-9]+)?)\s*g/i,
    ]),
  };

  return {
    rawText: rawOcrText,
    cleanedIngredientsText,
    parsedIngredients,
    detectedENumbers,
    allergens,
    extractedNutritionPer100g,
    warnings,
  };
}

export function compareLabelWithDatabase(
  ocrText: string,
  databaseIngredientsText: string | null,
): { hasDiscrepancy: boolean; differences: string[] } {
  if (!databaseIngredientsText || !databaseIngredientsText.trim()) {
    return {
      hasDiscrepancy: true,
      differences: ['Database record does not contain an ingredient list to compare against.'],
    };
  }

  const normalizeTokens = (txt: string) =>
    new Set(
      splitIngredientList(txt.toLowerCase())
        .map((s) => s.replace(/[^a-z0-9\s]/g, '').trim())
        .filter((s) => s.length >= 2),
    );

  const ocrSet = normalizeTokens(ocrText);
  const dbSet = normalizeTokens(databaseIngredientsText);

  const onlyInOcr = Array.from(ocrSet).filter((item) => !dbSet.has(item));
  const onlyInDb = Array.from(dbSet).filter((item) => !ocrSet.has(item));

  const differences: string[] = [];
  if (onlyInOcr.length > 0) {
    differences.push(`Present on scanned label but not in database text: ${onlyInOcr.slice(0, 6).join(', ')}`);
  }
  if (onlyInDb.length > 0) {
    differences.push(`Present in database text but not matched in scanned label: ${onlyInDb.slice(0, 6).join(', ')}`);
  }

  const ocrENums = new Set(extractENumbersFromText(ocrText));
  const dbENums = new Set(extractENumbersFromText(databaseIngredientsText));
  const missingAdditives = Array.from(ocrENums).filter((e) => !dbENums.has(e));
  if (missingAdditives.length > 0) {
    differences.push(`E-numbers detected on label not listed in database ingredients: ${missingAdditives.join(', ')}`);
  }

  return {
    hasDiscrepancy: differences.length > 0,
    differences,
  };
}
