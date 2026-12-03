'use client';

import {
  DEFAULT_PERSONAL_PROFILE,
  PersonalFoodProfile,
  ProductAnalysisReport,
} from '@foodscope/core';

export interface ScanHistoryItem {
  barcode: string;
  productName: string;
  brands: string | null;
  scannedAt: string;
  overallScore: number | null;
  novaGroup: 1 | 2 | 3 | 4 | null;
  dataCompleteness: string;
  methodologyVersion: string;
  warningsCount: number;
}

export interface LocalBackupPayload {
  schemaVersion: '1.0.0';
  exportedAt: string;
  profile: PersonalFoodProfile;
  history: ScanHistoryItem[];
  favourites: ScanHistoryItem[];
}

const HISTORY_KEY = 'foodscope_history_v1';
const FAVOURITES_KEY = 'foodscope_favourites_v1';
const PROFILE_KEY = 'foodscope_profile_v1';
const CACHE_PREFIX = 'foodscope_product_cache_v1_';

function safeParseJson<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function getLocalProfile(): PersonalFoodProfile {
  if (typeof window === 'undefined') return DEFAULT_PERSONAL_PROFILE;
  return {
    ...DEFAULT_PERSONAL_PROFILE,
    ...safeParseJson<Partial<PersonalFoodProfile>>(window.localStorage.getItem(PROFILE_KEY), {}),
  };
}

export function saveLocalProfile(profile: PersonalFoodProfile): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
}

export function getScanHistory(): ScanHistoryItem[] {
  if (typeof window === 'undefined') return [];
  return safeParseJson<ScanHistoryItem[]>(window.localStorage.getItem(HISTORY_KEY), []);
}

export function recordScanHistory(report: ProductAnalysisReport): ScanHistoryItem[] {
  if (typeof window === 'undefined') return [];
  const item: ScanHistoryItem = {
    barcode: report.product.barcode,
    productName: report.product.productName ?? `Product ${report.product.barcode}`,
    brands: report.product.brands,
    scannedAt: new Date().toISOString(),
    overallScore: report.analysis.overallScore,
    novaGroup: report.analysis.nova.group,
    dataCompleteness: report.analysis.dataCompleteness,
    methodologyVersion: report.analysis.methodologyVersion,
    warningsCount:
      report.analysis.allergens.declared.length +
      report.analysis.concerns.length,
  };
  const current = getScanHistory().filter((h) => h.barcode !== item.barcode);
  const next = [item, ...current].slice(0, 50);
  window.localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
  return next;
}

export function deleteHistoryItem(barcode: string): ScanHistoryItem[] {
  if (typeof window === 'undefined') return [];
  const next = getScanHistory().filter((h) => h.barcode !== barcode);
  window.localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
  return next;
}

export function clearScanHistory(): void {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(HISTORY_KEY);
}

export function getFavourites(): ScanHistoryItem[] {
  if (typeof window === 'undefined') return [];
  return safeParseJson<ScanHistoryItem[]>(window.localStorage.getItem(FAVOURITES_KEY), []);
}

export function toggleFavourite(report: ProductAnalysisReport): { saved: boolean; items: ScanHistoryItem[] } {
  if (typeof window === 'undefined') return { saved: false, items: [] };
  const current = getFavourites();
  const exists = current.some((f) => f.barcode === report.product.barcode);
  let next: ScanHistoryItem[];
  if (exists) {
    next = current.filter((f) => f.barcode !== report.product.barcode);
  } else {
    next = [
      {
        barcode: report.product.barcode,
        productName: report.product.productName ?? `Product ${report.product.barcode}`,
        brands: report.product.brands,
        scannedAt: new Date().toISOString(),
        overallScore: report.analysis.overallScore,
        novaGroup: report.analysis.nova.group,
        dataCompleteness: report.analysis.dataCompleteness,
        methodologyVersion: report.analysis.methodologyVersion,
        warningsCount:
          report.analysis.allergens.declared.length + report.analysis.concerns.length,
      },
      ...current,
    ].slice(0, 50);
  }
  window.localStorage.setItem(FAVOURITES_KEY, JSON.stringify(next));
  return { saved: !exists, items: next };
}

export function cacheProductReport(report: ProductAnalysisReport): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      `${CACHE_PREFIX}${report.product.barcode}`,
      JSON.stringify({ cachedAt: new Date().toISOString(), report }),
    );
  } catch {
    // ignore quota errors
  }
}

export function getCachedProductReport(
  barcode: string,
): { cachedAt: string; report: ProductAnalysisReport } | null {
  if (typeof window === 'undefined') return null;
  return safeParseJson<{ cachedAt: string; report: ProductAnalysisReport } | null>(
    window.localStorage.getItem(`${CACHE_PREFIX}${barcode}`),
    null,
  );
}

export function exportLocalBackup(): LocalBackupPayload {
  return {
    schemaVersion: '1.0.0',
    exportedAt: new Date().toISOString(),
    profile: getLocalProfile(),
    history: getScanHistory(),
    favourites: getFavourites(),
  };
}

export function importLocalBackup(rawJson: string): { ok: boolean; error?: string } {
  try {
    const parsed = JSON.parse(rawJson) as Partial<LocalBackupPayload>;
    if (!parsed || parsed.schemaVersion !== '1.0.0' || !parsed.profile) {
      return { ok: false, error: 'Invalid FoodScope backup file format or schemaVersion.' };
    }
    if (!Array.isArray(parsed.history) || !Array.isArray(parsed.favourites)) {
      return { ok: false, error: 'Backup file must contain valid history and favourites arrays.' };
    }
    saveLocalProfile({ ...DEFAULT_PERSONAL_PROFILE, ...parsed.profile });
    window.localStorage.setItem(HISTORY_KEY, JSON.stringify(parsed.history.slice(0, 50)));
    window.localStorage.setItem(FAVOURITES_KEY, JSON.stringify(parsed.favourites.slice(0, 50)));
    return { ok: true };
  } catch {
    return { ok: false, error: 'Could not parse JSON backup file.' };
  }
}
