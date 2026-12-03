import { splitIngredientList } from './ocr-parser';
import { NormalizedProduct, NutrimentValuesPer100g } from './types';

export const FOODSCOPE_USER_AGENT =
  'FoodScope/0.1.0 (https://github.com/DLinacre/FoodScope)';

const PRODUCT_FIELDS = [
  'code',
  'product_name',
  'product_name_en',
  'brands',
  'quantity',
  'serving_size',
  'categories_tags',
  'countries_tags',
  'ingredients_text',
  'ingredients_text_en',
  'additives_tags',
  'allergens_tags',
  'traces_tags',
  'labels_tags',
  'nova_group',
  'image_front_url',
  'image_ingredients_url',
  'image_nutrition_url',
  'nutriments',
].join(',');

const BEVERAGE_CATEGORY_HINTS = [
  'en:beverages',
  'en:sodas',
  'en:juices-and-nectars',
  'en:waters',
  'en:teas',
  'en:coffees',
  'en:plant-based-beverages',
  'en:energy-drinks',
  'en:soft-drinks',
];

export type AdapterStatus =
  | { ok: true; product: NormalizedProduct; cached: boolean }
  | { ok: false; status: 'not_found' | 'rate_limited' | 'upstream_unavailable' | 'invalid_input'; message: string; retryAfterSeconds?: number };

export type SearchAdapterResult =
  | { ok: true; products: NormalizedProduct[]; totalCount: number; cached: boolean }
  | { ok: false; status: 'rate_limited' | 'upstream_unavailable' | 'invalid_input'; message: string; retryAfterSeconds?: number };

class SlidingWindowLimiter {
  private timestamps: number[] = [];

  constructor(private readonly maxRequests: number, private readonly windowMs: number) {}

  tryAcquire(now = Date.now()): { allowed: boolean; retryAfterSeconds: number } {
    this.timestamps = this.timestamps.filter((t) => now - t < this.windowMs);
    if (this.timestamps.length >= this.maxRequests) {
      const oldest = this.timestamps[0];
      const waitMs = Math.max(1000, this.windowMs - (now - oldest));
      return { allowed: false, retryAfterSeconds: Math.ceil(waitMs / 1000) };
    }
    this.timestamps.push(now);
    return { allowed: true, retryAfterSeconds: 0 };
  }
}

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

class TtlCache<T> {
  private readonly store = new Map<string, CacheEntry<T>>();

  constructor(private readonly maxSize = 250) {}

  get(key: string, now = Date.now()): T | undefined {
    const entry = this.store.get(key);
    if (!entry) return undefined;
    if (now > entry.expiresAt) {
      this.store.delete(key);
      return undefined;
    }
    // refresh LRU position
    this.store.delete(key);
    this.store.set(key, entry);
    return entry.value;
  }

  set(key: string, value: T, ttlMs: number, now = Date.now()): void {
    if (this.store.size >= this.maxSize) {
      const firstKey = this.store.keys().next().value;
      if (firstKey !== undefined) this.store.delete(firstKey);
    }
    this.store.set(key, { value, expiresAt: now + ttlMs });
  }

  clear(): void {
    this.store.clear();
  }
}

function readNum(obj: Record<string, unknown> | undefined, keys: string[]): number | null {
  if (!obj) return null;
  for (const key of keys) {
    const val = obj[key];
    if (typeof val === 'number' && Number.isFinite(val)) {
      return val;
    }
    if (typeof val === 'string' && val.trim() !== '') {
      const parsed = Number.parseFloat(val);
      if (Number.isFinite(parsed)) return parsed;
    }
  }
  return null;
}

export function mapOffProductRecord(
  rawProduct: Record<string, unknown>,
  fallbackBarcode: string,
  retrievedAt = new Date().toISOString(),
): NormalizedProduct {
  const code = typeof rawProduct.code === 'string' && rawProduct.code ? rawProduct.code : fallbackBarcode;
  const productName =
    (typeof rawProduct.product_name_en === 'string' && rawProduct.product_name_en.trim()) ||
    (typeof rawProduct.product_name === 'string' && rawProduct.product_name.trim()) ||
    null;
  const brands = typeof rawProduct.brands === 'string' && rawProduct.brands.trim() ? rawProduct.brands.trim() : null;
  const quantity = typeof rawProduct.quantity === 'string' && rawProduct.quantity.trim() ? rawProduct.quantity.trim() : null;
  const servingSize =
    typeof rawProduct.serving_size === 'string' && rawProduct.serving_size.trim()
      ? rawProduct.serving_size.trim()
      : null;

  const categoriesTags = Array.isArray(rawProduct.categories_tags)
    ? rawProduct.categories_tags.filter((v): v is string => typeof v === 'string')
    : [];
  const countriesTags = Array.isArray(rawProduct.countries_tags)
    ? rawProduct.countries_tags.filter((v): v is string => typeof v === 'string')
    : [];
  const additivesTags = Array.isArray(rawProduct.additives_tags)
    ? rawProduct.additives_tags.filter((v): v is string => typeof v === 'string')
    : [];
  const allergensTags = Array.isArray(rawProduct.allergens_tags)
    ? rawProduct.allergens_tags.filter((v): v is string => typeof v === 'string')
    : [];
  const tracesTags = Array.isArray(rawProduct.traces_tags)
    ? rawProduct.traces_tags.filter((v): v is string => typeof v === 'string')
    : [];
  const labelsTags = Array.isArray(rawProduct.labels_tags)
    ? rawProduct.labels_tags.filter((v): v is string => typeof v === 'string')
    : [];

  const ingredientsText =
    (typeof rawProduct.ingredients_text_en === 'string' && rawProduct.ingredients_text_en.trim()) ||
    (typeof rawProduct.ingredients_text === 'string' && rawProduct.ingredients_text.trim()) ||
    null;

  const parsedIngredients = ingredientsText ? splitIngredientList(ingredientsText) : [];

  const rawNutriments =
    rawProduct.nutriments && typeof rawProduct.nutriments === 'object'
      ? (rawProduct.nutriments as Record<string, unknown>)
      : undefined;

  const energyKj = readNum(rawNutriments, ['energy-kj_100g', 'energy-kj', 'energy_100g']);
  const energyKcal = readNum(rawNutriments, ['energy-kcal_100g', 'energy-kcal']);
  const fatG = readNum(rawNutriments, ['fat_100g', 'fat']);
  const saturatedFatG = readNum(rawNutriments, ['saturated-fat_100g', 'saturated-fat']);
  const carbohydratesG = readNum(rawNutriments, ['carbohydrates_100g', 'carbohydrates']);
  const sugarsG = readNum(rawNutriments, ['sugars_100g', 'sugars']);
  const fiberG = readNum(rawNutriments, ['fiber_100g', 'fiber']);
  const proteinsG = readNum(rawNutriments, ['proteins_100g', 'proteins']);
  const saltG = readNum(rawNutriments, ['salt_100g', 'salt']);
  const sodiumG = readNum(rawNutriments, ['sodium_100g', 'sodium']);
  const fruitsVegetablesNutsPercent = readNum(rawNutriments, [
    'fruits-vegetables-nuts-estimate-from-ingredients_100g',
    'fruits-vegetables-legumes-estimate-from-ingredients_100g',
    'fruits-vegetables-nuts_100g',
  ]);

  const nutriments: NutrimentValuesPer100g = {
    energyKj: energyKj ?? (energyKcal !== null ? Math.round(energyKcal * 4.184) : null),
    energyKcal: energyKcal ?? (energyKj !== null ? Math.round(energyKj / 4.184) : null),
    fatG,
    saturatedFatG,
    carbohydratesG,
    sugarsG,
    fiberG,
    proteinsG,
    saltG: saltG ?? (sodiumG !== null ? Number((sodiumG * 2.5).toFixed(3)) : null),
    sodiumG: sodiumG ?? (saltG !== null ? Number((saltG / 2.5).toFixed(4)) : null),
    fruitsVegetablesNutsPercent,
  };

  const rawNova =
    typeof rawProduct.nova_group === 'number'
      ? rawProduct.nova_group
      : readNum(rawNutriments, ['nova-group_100g', 'nova-group']);
  const novaGroupFromSource =
    rawNova === 1 || rawNova === 2 || rawNova === 3 || rawNova === 4 ? rawNova : null;

  const isBeverage = categoriesTags.some((tag) =>
    BEVERAGE_CATEGORY_HINTS.some((hint) => tag.toLowerCase().includes(hint)),
  );

  const missingFields: string[] = [];
  if (!productName) missingFields.push('product_name');
  if (!ingredientsText) missingFields.push('ingredients_text');
  if (nutriments.energyKj === null) missingFields.push('energy');
  if (nutriments.saturatedFatG === null) missingFields.push('saturated_fat');
  if (nutriments.sugarsG === null) missingFields.push('sugars');
  if (nutriments.saltG === null) missingFields.push('salt');
  if (nutriments.proteinsG === null) missingFields.push('proteins');
  if (nutriments.fiberG === null) missingFields.push('fiber');

  let dataCompletenessState: NormalizedProduct['source']['dataCompletenessState'] = 'well_documented';
  if (missingFields.length >= 4 || !ingredientsText || nutriments.energyKj === null) {
    dataCompletenessState = 'poorly_documented';
  } else if (missingFields.length > 0) {
    dataCompletenessState = 'partially_documented';
  }

  return {
    barcode: code,
    normalizedFormat: code.length === 8 ? 'EAN-8' : code.length === 12 ? 'UPC-A' : 'EAN-13',
    productName,
    brands,
    quantity,
    servingSize,
    categoriesTags,
    countriesTags,
    ingredientsText,
    parsedIngredients,
    additivesTags,
    allergensTags,
    tracesTags,
    labelsTags,
    novaGroupFromSource,
    isBeverage,
    imageFrontUrl:
      typeof rawProduct.image_front_url === 'string' ? rawProduct.image_front_url : null,
    imageIngredientsUrl:
      typeof rawProduct.image_ingredients_url === 'string' ? rawProduct.image_ingredients_url : null,
    imageNutritionUrl:
      typeof rawProduct.image_nutrition_url === 'string' ? rawProduct.image_nutrition_url : null,
    nutriments,
    source: {
      provider: 'open_food_facts',
      url: `https://world.openfoodfacts.org/product/${encodeURIComponent(code)}`,
      licence: 'Open Database License (ODbL v1.0) / DbCL v1.0 / Images CC BY-SA 3.0',
      retrievedAt,
      dataCompletenessState,
      missingFields,
      limitations:
        'Open Food Facts product data is crowd-sourced and may be incomplete or lag behind current retail packaging.',
    },
  };
}

export interface OffClientOptions {
  fetchFn?: typeof fetch;
  apiBaseUrl?: string;
  searchBaseUrl?: string;
  timeoutMs?: number;
  maxRetries?: number;
}

export class OpenFoodFactsClient {
  private readonly fetchFn: typeof fetch;
  private readonly apiBaseUrl: string;
  private readonly searchBaseUrl: string;
  private readonly timeoutMs: number;
  private readonly maxRetries: number;
  private readonly productLimiter = new SlidingWindowLimiter(12, 60_000);
  private readonly searchLimiter = new SlidingWindowLimiter(8, 60_000);
  private readonly productCache = new TtlCache<AdapterStatus>(300);
  private readonly searchCache = new TtlCache<SearchAdapterResult>(150);
  private readonly inflightProducts = new Map<string, Promise<AdapterStatus>>();

  constructor(options: OffClientOptions = {}) {
    this.fetchFn = options.fetchFn ?? fetch;
    this.apiBaseUrl = (options.apiBaseUrl ?? 'https://world.openfoodfacts.org').replace(/\/$/, '');
    this.searchBaseUrl = (options.searchBaseUrl ?? 'https://search.openfoodfacts.org').replace(/\/$/, '');
    this.timeoutMs = options.timeoutMs ?? 9000;
    this.maxRetries = options.maxRetries ?? 2;
  }

  clearCaches(): void {
    this.productCache.clear();
    this.searchCache.clear();
  }

  private async fetchWithRetry(url: string): Promise<Response> {
    let lastError: unknown;
    for (let attempt = 0; attempt <= this.maxRetries; attempt += 1) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), this.timeoutMs);
      try {
        const res = await this.fetchFn(url, {
          method: 'GET',
          headers: {
            Accept: 'application/json',
            'User-Agent': FOODSCOPE_USER_AGENT,
          },
          signal: controller.signal,
        });
        clearTimeout(timer);
        if (res.status >= 500 && attempt < this.maxRetries) {
          await new Promise((r) => setTimeout(r, 300 * 2 ** attempt));
          continue;
        }
        return res;
      } catch (err) {
        clearTimeout(timer);
        lastError = err;
        if (attempt < this.maxRetries) {
          await new Promise((r) => setTimeout(r, 300 * 2 ** attempt));
          continue;
        }
      }
    }
    throw lastError instanceof Error ? lastError : new Error('Upstream request failed');
  }

  async getProductByBarcode(barcode: string): Promise<AdapterStatus> {
    const clean = barcode.trim();
    if (!/^\d{8,14}$/.test(clean)) {
      return {
        ok: false,
        status: 'invalid_input',
        message: 'Barcode must be 8 to 14 digits.',
      };
    }

    const cached = this.productCache.get(clean);
    if (cached) {
      return cached.ok ? { ...cached, cached: true } : cached;
    }

    const existing = this.inflightProducts.get(clean);
    if (existing) return existing;

    const promise = (async (): Promise<AdapterStatus> => {
      const quota = this.productLimiter.tryAcquire();
      if (!quota.allowed) {
        return {
          ok: false,
          status: 'rate_limited',
          message: 'Open Food Facts product read rate limit protection triggered. Please retry shortly.',
          retryAfterSeconds: quota.retryAfterSeconds,
        };
      }

      const url = `${this.apiBaseUrl}/api/v3/product/${encodeURIComponent(clean)}?product_type=all&fields=${encodeURIComponent(PRODUCT_FIELDS)}`;
      try {
        const res = await this.fetchWithRetry(url);
        if (res.status === 404) {
          const notFound: AdapterStatus = {
            ok: false,
            status: 'not_found',
            message: `No Open Food Facts product record found for barcode ${clean}.`,
          };
          this.productCache.set(clean, notFound, 5 * 60_000);
          return notFound;
        }
        if (res.status === 429) {
          return {
            ok: false,
            status: 'rate_limited',
            message: 'Open Food Facts rate limit reached upstream.',
            retryAfterSeconds: 60,
          };
        }
        if (!res.ok) {
          return {
            ok: false,
            status: 'upstream_unavailable',
            message: `Open Food Facts temporarily unavailable (HTTP ${res.status}).`,
          };
        }

        const payload = (await res.json()) as Record<string, unknown>;
        const rawProduct = payload.product;
        if (!rawProduct || typeof rawProduct !== 'object') {
          const notFound: AdapterStatus = {
            ok: false,
            status: 'not_found',
            message: `Product record unavailable for barcode ${clean}.`,
          };
          this.productCache.set(clean, notFound, 5 * 60_000);
          return notFound;
        }

        const mapped = mapOffProductRecord(rawProduct as Record<string, unknown>, clean);
        const result: AdapterStatus = { ok: true, product: mapped, cached: false };
        this.productCache.set(clean, result, 15 * 60_000);
        return result;
      } catch {
        return {
          ok: false,
          status: 'upstream_unavailable',
          message: 'Open Food Facts is temporarily unreachable or timed out.',
        };
      } finally {
        this.inflightProducts.delete(clean);
      }
    })();

    this.inflightProducts.set(clean, promise);
    return promise;
  }

  async searchProducts(params: {
    query: string;
    pageSize?: number;
    countryTag?: string | null;
  }): Promise<SearchAdapterResult> {
    const q = params.query.trim();
    if (q.length < 2) {
      return {
        ok: false,
        status: 'invalid_input',
        message: 'Search query must be at least 2 characters.',
      };
    }

    const pageSize = Math.min(24, Math.max(1, params.pageSize ?? 12));
    const cacheKey = `${q}|${pageSize}|${params.countryTag ?? 'all'}`;
    const cached = this.searchCache.get(cacheKey);
    if (cached) {
      return cached.ok ? { ...cached, cached: true } : cached;
    }

    const quota = this.searchLimiter.tryAcquire();
    if (!quota.allowed) {
      return {
        ok: false,
        status: 'rate_limited',
        message: 'Search rate limit protection triggered. Please retry shortly.',
        retryAfterSeconds: quota.retryAfterSeconds,
      };
    }

    const fullQuery = params.countryTag
      ? `${q} countries_tags:"${params.countryTag}"`
      : q;
    const url = `${this.searchBaseUrl}/search?q=${encodeURIComponent(fullQuery)}&page_size=${pageSize}&fields=${encodeURIComponent(PRODUCT_FIELDS)}`;

    try {
      const res = await this.fetchWithRetry(url);
      if (res.status === 429) {
        return {
          ok: false,
          status: 'rate_limited',
          message: 'Open Food Facts search rate limit reached upstream.',
          retryAfterSeconds: 60,
        };
      }
      if (!res.ok) {
        return {
          ok: false,
          status: 'upstream_unavailable',
          message: `Open Food Facts search temporarily unavailable (HTTP ${res.status}).`,
        };
      }
      const data = (await res.json()) as {
        hits?: Array<Record<string, unknown>>;
        count?: number;
      };
      const hits = Array.isArray(data.hits) ? data.hits : [];
      const products = hits
        .map((hit) => mapOffProductRecord(hit, String(hit.code ?? '')))
        .filter((p) => /^\d{8,14}$/.test(p.barcode));

      const result: SearchAdapterResult = {
        ok: true,
        products,
        totalCount: typeof data.count === 'number' ? data.count : products.length,
        cached: false,
      };
      this.searchCache.set(cacheKey, result, 10 * 60_000);
      return result;
    } catch {
      return {
        ok: false,
        status: 'upstream_unavailable',
        message: 'Open Food Facts search is temporarily unreachable.',
      };
    }
  }
}

export const defaultOffClient = new OpenFoodFactsClient();
