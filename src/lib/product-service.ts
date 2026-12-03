import {
  defaultOffClient,
  evaluateProduct,
  getContaminantsPolicy,
  rankComparableAlternatives,
  validateAndNormalizeBarcode,
  ProductAnalysisReport,
} from '@foodscope/core';

export type ProductLookupResult =
  | { ok: true; report: ProductAnalysisReport; cached: boolean }
  | {
      ok: false;
      httpStatus: number;
      code: 'invalid_barcode' | 'not_found' | 'rate_limited' | 'upstream_unavailable';
      message: string;
      retryAfterSeconds?: number;
    };

export async function lookupAndAnalyseProduct(
  rawBarcode: string,
  options: { includeAlternatives?: boolean } = {},
): Promise<ProductLookupResult> {
  const validation = validateAndNormalizeBarcode(rawBarcode);
  const digitsOnly = rawBarcode.trim().replace(/\s+/g, '');

  // Open Food Facts holds occasional legacy/store barcodes that fail GS1 check digit,
  // so reject clearly malformed barcodes (<8 or >14 digits or non-numeric) while allowing
  // valid length numeric barcodes if explicitly requested, surfacing a check-digit warning if needed.
  if (!/^\d{8,14}$/.test(digitsOnly)) {
    return {
      ok: false,
      httpStatus: 400,
      code: 'invalid_barcode',
      message: validation.error ?? 'Barcode must be 8 to 14 digits.',
    };
  }

  const lookupCode = validation.valid ? validation.normalized : digitsOnly;
  const offResult = await defaultOffClient.getProductByBarcode(lookupCode);

  if (!offResult.ok) {
    const httpStatus =
      offResult.status === 'not_found'
        ? 404
        : offResult.status === 'rate_limited'
          ? 429
          : offResult.status === 'invalid_input'
            ? 400
            : 503;

    return {
      ok: false,
      httpStatus,
      code:
        offResult.status === 'invalid_input'
          ? 'invalid_barcode'
          : offResult.status,
      message: offResult.message,
      retryAfterSeconds: offResult.retryAfterSeconds,
    };
  }

  const product = offResult.product;
  const analysis = evaluateProduct(product);
  if (!validation.checkDigitValid) {
    analysis.missingDataNotes.push(
      `Check-digit notice: barcode "${digitsOnly}" failed strict GS1 check-digit validation; verify digits against packaging.`,
    );
  }

  const policy = getContaminantsPolicy();
  let alternatives: ProductAnalysisReport['alternatives'] = [];

  if (options.includeAlternatives && product.categoriesTags.length > 0) {
    // Pick the most specific English category tag for real comparable alternatives
    const preferredCategory =
      [...product.categoriesTags]
        .reverse()
        .find((tag) => tag.startsWith('en:') && !tag.includes('foods') && !tag.includes('beverages')) ??
      product.categoriesTags[product.categoriesTags.length - 1];

    if (preferredCategory) {
      const categoryQuery = preferredCategory.replace(/^en:/, '').replace(/-/g, ' ');
      const searchRes = await defaultOffClient.searchProducts({
        query: categoryQuery,
        pageSize: 12,
        countryTag: 'en:united-kingdom',
      });
      if (searchRes.ok) {
        alternatives = rankComparableAlternatives(product, analysis, searchRes.products, 4);
      }
    }
  }

  return {
    ok: true,
    cached: offResult.cached,
    report: {
      product,
      analysis,
      contaminants: {
        productSpecificReportAvailable: false,
        message: policy.productSpecificDefaultMessage,
        reports: [],
      },
      alternatives,
    },
  };
}
