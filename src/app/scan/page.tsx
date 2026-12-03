'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ChangeEvent, FormEvent, useEffect, useRef, useState } from 'react';
import {
  Camera,
  Download,
  FileText,
  History,
  ImageUp,
  Search,
  Settings2,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  DEFAULT_PERSONAL_PROFILE,
  getUkAllergensList,
  PersonalFoodProfile,
  ProductAnalysisReport,
} from '@foodscope/core';
import { BarcodeQuickLookup } from '@/components/BarcodeQuickLookup';
import { ProductReportView } from '@/components/ProductReportView';
import {
  clearScanHistory,
  deleteHistoryItem,
  exportLocalBackup,
  getFavourites,
  getLocalProfile,
  getScanHistory,
  importLocalBackup,
  saveLocalProfile,
  ScanHistoryItem,
} from '@/lib/local-store';

type ScanTab = 'barcode' | 'ocr' | 'search' | 'history' | 'profile';

interface SearchResultEntry {
  product: {
    barcode: string;
    productName: string | null;
    brands: string | null;
    imageFrontUrl: string | null;
    nutriments: { sugarsG: number | null; saltG: number | null };
  };
  analysis: {
    overallScore: number | null;
    nova: { group: 1 | 2 | 3 | 4 | null };
  };
}

export default function ScanPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<ScanTab>('barcode');

  // Camera scanner state
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const controlsRef = useRef<{ stop: () => void } | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [imageDecodeStatus, setImageDecodeStatus] = useState<string | null>(null);

  // OCR label analyser state
  const [ocrStatus, setOcrStatus] = useState<string | null>(null);
  const [ocrConfidence, setOcrConfidence] = useState<number | null>(null);
  const [productNameInput, setProductNameInput] = useState('');
  const [ingredientsInput, setIngredientsInput] = useState('');
  const [energyKcalInput, setEnergyKcalInput] = useState('');
  const [satFatInput, setSatFatInput] = useState('');
  const [sugarsInput, setSugarsInput] = useState('');
  const [saltInput, setSaltInput] = useState('');
  const [proteinInput, setProteinInput] = useState('');
  const [fibreInput, setFibreInput] = useState('');
  const [ocrReport, setOcrReport] = useState<ProductAnalysisReport | null>(null);
  const [ocrError, setOcrError] = useState<string | null>(null);

  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [ukOnly, setUkOnly] = useState(true);
  const [novaFilter, setNovaFilter] = useState('all');
  const [maxSugars, setMaxSugars] = useState('');
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [searchResults, setSearchResults] = useState<SearchResultEntry[]>([]);

  // Local history, favourites & profile
  const [history, setHistory] = useState<ScanHistoryItem[]>([]);
  const [favourites, setFavourites] = useState<ScanHistoryItem[]>([]);
  const [profile, setProfile] = useState<PersonalFoodProfile>(DEFAULT_PERSONAL_PROFILE);
  const [customExcludeInput, setCustomExcludeInput] = useState('');
  const [backupMessage, setBackupMessage] = useState<string | null>(null);

  const ukAllergens = getUkAllergensList();

  useEffect(() => {
    const id = window.setTimeout(() => {
      setHistory(getScanHistory());
      setFavourites(getFavourites());
      setProfile(getLocalProfile());
      if (window.location.hash === '#profile') {
        setActiveTab('profile');
      }
    }, 0);
    return () => {
      window.clearTimeout(id);
      controlsRef.current?.stop();
    };
  }, []);

  const stopCamera = () => {
    controlsRef.current?.stop();
    controlsRef.current = null;
    setCameraActive(false);
  };

  const startCamera = async () => {
    setCameraError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError(
        'Camera access is unavailable in this browser context. Use manual barcode entry or upload a barcode image instead.',
      );
      return;
    }

    try {
      setCameraActive(true);
      const { BrowserMultiFormatReader } = await import('@zxing/browser');
      const reader = new BrowserMultiFormatReader();
      if (!videoRef.current) return;
      const controls = await reader.decodeFromVideoDevice(
        undefined,
        videoRef.current,
        (result) => {
          if (result) {
            const code = result.getText().trim();
            if (/^\d{8,14}$/.test(code)) {
              controls.stop();
              setCameraActive(false);
              router.push(`/product/${encodeURIComponent(code)}`);
            }
          }
        },
      );
      controlsRef.current = controls;
    } catch (err) {
      setCameraActive(false);
      setCameraError(
        err instanceof Error
          ? `Camera could not be started (${err.message}). Manual entry and image upload remain ready below.`
          : 'Camera permission denied or unavailable.',
      );
    }
  };

  const handleBarcodeImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageDecodeStatus('Scanning image for barcode...');
    const objectUrl = URL.createObjectURL(file);
    try {
      const { BrowserMultiFormatReader } = await import('@zxing/browser');
      const reader = new BrowserMultiFormatReader();
      const result = await reader.decodeFromImageUrl(objectUrl);
      const code = result.getText().trim();
      setImageDecodeStatus(`Detected barcode: ${code}`);
      router.push(`/product/${encodeURIComponent(code)}`);
    } catch {
      setImageDecodeStatus(
        'Could not detect a clear EAN/UPC barcode in that image. Try cropping closer or entering the digits manually.',
      );
    } finally {
      URL.revokeObjectURL(objectUrl);
    }
  };

  const handleOcrImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setOcrError(null);
    setOcrStatus('Running local on-device OCR (Tesseract WASM)...');
    try {
      const Tesseract = await import('tesseract.js');
      const result = await Tesseract.recognize(file, 'eng');
      const rawText = result.data.text ?? '';
      const confidence = Math.round(result.data.confidence ?? 0);
      setOcrConfidence(confidence);
      setIngredientsInput(rawText.trim());
      setOcrStatus(
        `OCR complete (${confidence}% confidence). Review and edit the text below before running analysis.`,
      );
    } catch {
      setOcrStatus(null);
      setOcrError('OCR could not read the image. Paste or type the ingredient list directly below.');
    }
  };

  const handleAnalyseLabel = async (e: FormEvent) => {
    e.preventDefault();
    setOcrError(null);
    if (!ingredientsInput.trim()) {
      setOcrError('Enter or scan an ingredient list first.');
      return;
    }

    const numOrNull = (val: string) => {
      const parsed = Number.parseFloat(val);
      return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
    };

    const hasAnyNutrition = [energyKcalInput, satFatInput, sugarsInput, saltInput, proteinInput].some(
      (v) => v.trim() !== '',
    );

    try {
      const res = await fetch('/api/v1/analyse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productName: productNameInput.trim() || 'Scanned Ingredient Label',
          ingredientsText: ingredientsInput.trim(),
          rawOcrText: ingredientsInput.trim(),
          ocrConfidence,
          nutriments: hasAnyNutrition
            ? {
                energyKcal: numOrNull(energyKcalInput),
                saturatedFatG: numOrNull(satFatInput),
                sugarsG: numOrNull(sugarsInput),
                saltG: numOrNull(saltInput),
                proteinsG: numOrNull(proteinInput),
                fiberG: numOrNull(fibreInput),
              }
            : undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setOcrError(json.message ?? 'Analysis failed.');
        return;
      }
      setOcrReport({
        product: json.product,
        analysis: json.analysis,
        contaminants: {
          productSpecificReportAvailable: false,
          message: 'No product-specific laboratory data available.',
          reports: [],
        },
        alternatives: [],
      });
    } catch {
      setOcrError('Could not reach the FoodScope analysis endpoint.');
    }
  };

  const handleSearch = async (e: FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim().length < 2) {
      setSearchError('Enter at least 2 characters to search.');
      return;
    }
    setSearchLoading(true);
    setSearchError(null);
    try {
      const params = new URLSearchParams({
        q: searchQuery.trim(),
        ukOnly: String(ukOnly),
        nova: novaFilter,
      });
      if (maxSugars.trim()) params.set('maxSugars', maxSugars.trim());
      const res = await fetch(`/api/v1/search?${params.toString()}`);
      const json = await res.json();
      if (!res.ok) {
        setSearchError(json.message ?? 'Search temporarily unavailable.');
        setSearchResults([]);
      } else {
        setSearchResults(json.items ?? []);
      }
    } catch {
      setSearchError('Search request failed.');
    } finally {
      setSearchLoading(false);
    }
  };

  const updateProfile = (next: PersonalFoodProfile) => {
    setProfile(next);
    saveLocalProfile(next);
  };

  const toggleAllergen = (id: string) => {
    const exists = profile.excludedAllergens.includes(id);
    const next = exists
      ? profile.excludedAllergens.filter((a) => a !== id)
      : [...profile.excludedAllergens, id];
    updateProfile({ ...profile, excludedAllergens: next });
  };

  const handleExportBackup = () => {
    const payload = exportLocalBackup();
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `foodscope-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportBackup = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = importLocalBackup(text);
    if (res.ok) {
      setProfile(getLocalProfile());
      setHistory(getScanHistory());
      setFavourites(getFavourites());
      setBackupMessage('Backup validated and restored locally.');
    } else {
      setBackupMessage(res.error ?? 'Backup restore failed.');
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">FoodScope Scanner</h1>
          <p className="mt-1 text-sm text-[var(--fs-ink-muted)]">
            Scan barcodes with your camera, decode uploaded product photos, run on-device ingredient
            OCR, or search Open Food Facts.
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-6 flex flex-wrap gap-2 border-b border-[var(--fs-border)] pb-3" role="tablist">
        {[
          { id: 'barcode', label: 'Barcode & Camera', icon: Camera },
          { id: 'ocr', label: 'Ingredient Label OCR', icon: FileText },
          { id: 'search', label: 'Product Search', icon: Search },
          { id: 'history', label: `History & Saved (${history.length})`, icon: History },
          { id: 'profile', label: 'Personal Profile & Backup', icon: Settings2 },
        ].map((tab) => (
          <button
            key={tab.id}
            role="tab"
            aria-selected={activeTab === tab.id}
            type="button"
            onClick={() => {
              if (tab.id !== 'barcode') stopCamera();
              setActiveTab(tab.id as ScanTab);
            }}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors fs-focus ${
              activeTab === tab.id
                ? 'bg-[var(--fs-accent)] text-black'
                : 'border border-[var(--fs-border)] bg-[var(--fs-surface)] text-[var(--fs-ink-muted)] hover:text-[var(--fs-ink)]'
            }`}
          >
            <tab.icon className="h-4 w-4" />
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* TAB 1: Barcode & Camera */}
      {activeTab === 'barcode' && (
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <div className="fs-card p-6">
            <h2 className="text-lg font-bold">Manual Barcode Lookup</h2>
            <p className="mt-1 text-xs text-[var(--fs-ink-muted)]">
              Supports EAN-13, EAN-8, UPC-A, UPC-E, and GTIN-14 with leading-zero preservation.
            </p>
            <div className="mt-4">
              <BarcodeQuickLookup />
            </div>

            <div className="mt-6 border-t border-[var(--fs-border)] pt-5">
              <h3 className="text-sm font-bold">Upload Barcode Photo</h3>
              <p className="mt-1 text-xs text-[var(--fs-ink-muted)]">
                Works even if your device has no live camera or camera permission is restricted.
              </p>
              <label className="mt-3 inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[var(--fs-border)] bg-[var(--fs-surface-2)] px-4 py-2.5 text-sm font-semibold hover:border-[var(--fs-accent)]">
                <ImageUp className="h-4 w-4 text-[var(--fs-accent)]" />
                <span>Choose Image Containing Barcode</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleBarcodeImageUpload}
                  className="sr-only"
                />
              </label>
              {imageDecodeStatus && (
                <p className="mt-2 text-xs text-[var(--fs-ink-muted)]">{imageDecodeStatus}</p>
              )}
            </div>
          </div>

          <div className="fs-card p-6">
            <h2 className="text-lg font-bold">Live Camera Scanner</h2>
            <p className="mt-1 text-xs text-[var(--fs-ink-muted)]">
              Camera permission is requested only when you click Start Camera. Video frames stay in
              your browser.
            </p>

            <div className="mt-4 overflow-hidden rounded-xl border border-[var(--fs-border)] bg-black">
              <video
                ref={videoRef}
                className="h-64 w-full object-cover"
                muted
                playsInline
                aria-label="Live barcode camera preview"
              />
            </div>

            <div className="mt-4 flex flex-wrap gap-3">
              {!cameraActive ? (
                <button
                  type="button"
                  onClick={startCamera}
                  className="inline-flex items-center gap-2 rounded-xl bg-[var(--fs-accent)] px-4 py-2.5 text-sm font-semibold text-black hover:opacity-90 fs-focus"
                >
                  <Camera className="h-4 w-4" />
                  <span>Start Camera Scan</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={stopCamera}
                  className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 py-2.5 text-sm font-semibold text-rose-300 fs-focus"
                >
                  Stop Camera
                </button>
              )}
            </div>

            {cameraError && (
              <p className="mt-3 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
                {cameraError}
              </p>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: Ingredient Label OCR */}
      {activeTab === 'ocr' && (
        <div className="mt-6 space-y-6">
          <div className="fs-card p-6">
            <h2 className="text-lg font-bold">Ingredient Label OCR &amp; Manual Analyser</h2>
            <p className="mt-1 text-xs text-[var(--fs-ink-muted)]">
              Upload a photograph of an ingredients &amp; nutrition panel to extract text locally in
              your browser, review OCR confidence, edit any misread words, and run full FoodScope
              analysis.
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[var(--fs-border)] bg-[var(--fs-surface-2)] px-4 py-2.5 text-sm font-semibold hover:border-[var(--fs-accent)]">
                <ImageUp className="h-4 w-4 text-[var(--fs-accent)]" />
                <span>Upload Label Photo for OCR</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleOcrImageUpload}
                  className="sr-only"
                />
              </label>
              {ocrStatus && <span className="text-xs text-[var(--fs-accent)]">{ocrStatus}</span>}
            </div>

            <form onSubmit={handleAnalyseLabel} className="mt-5 space-y-4">
              <div>
                <label htmlFor="ocr-product-name" className="block text-xs font-semibold">
                  Product Name (optional)
                </label>
                <input
                  id="ocr-product-name"
                  type="text"
                  value={productNameInput}
                  onChange={(e) => setProductNameInput(e.target.value)}
                  placeholder="e.g. Supermarket Oat Biscuits"
                  className="mt-1 w-full rounded-xl border border-[var(--fs-border)] bg-[var(--fs-surface-2)] px-3.5 py-2.5 text-sm fs-focus"
                />
              </div>

              <div>
                <label htmlFor="ocr-ingredients-text" className="block text-xs font-semibold">
                  Extracted or Pasted Ingredients List (edit before analysing)
                </label>
                <textarea
                  id="ocr-ingredients-text"
                  rows={4}
                  value={ingredientsInput}
                  onChange={(e) => setIngredientsInput(e.target.value)}
                  placeholder="Ingredients: Wholegrain oats (58%), sunflower oil, sugar, raising agents (sodium carbonates)..."
                  className="mt-1 w-full rounded-xl border border-[var(--fs-border)] bg-[var(--fs-surface-2)] p-3.5 text-sm fs-focus"
                />
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                {[
                  { id: 'kcal', label: 'Energy (kcal/100g)', val: energyKcalInput, set: setEnergyKcalInput },
                  { id: 'satfat', label: 'Sat Fat (g/100g)', val: satFatInput, set: setSatFatInput },
                  { id: 'sugars', label: 'Sugars (g/100g)', val: sugarsInput, set: setSugarsInput },
                  { id: 'salt', label: 'Salt (g/100g)', val: saltInput, set: setSaltInput },
                  { id: 'protein', label: 'Protein (g/100g)', val: proteinInput, set: setProteinInput },
                  { id: 'fibre', label: 'Fibre (g/100g)', val: fibreInput, set: setFibreInput },
                ].map((field) => (
                  <div key={field.id}>
                    <label htmlFor={`nutr-${field.id}`} className="block text-[11px] font-medium text-[var(--fs-ink-muted)]">
                      {field.label}
                    </label>
                    <input
                      id={`nutr-${field.id}`}
                      type="number"
                      step="0.01"
                      min="0"
                      value={field.val}
                      onChange={(e) => field.set(e.target.value)}
                      placeholder="Optional"
                      className="mt-1 w-full rounded-lg border border-[var(--fs-border)] bg-[var(--fs-surface-2)] px-2.5 py-2 text-sm fs-focus"
                    />
                  </div>
                ))}
              </div>

              {ocrError && <p className="text-xs text-[var(--fs-red)]">{ocrError}</p>}

              <button
                type="submit"
                className="rounded-xl bg-[var(--fs-accent)] px-5 py-2.5 text-sm font-semibold text-black hover:opacity-90 fs-focus"
              >
                Analyse Extracted Label
              </button>
            </form>
          </div>

          {ocrReport && <ProductReportView report={ocrReport} />}
        </div>
      )}

      {/* TAB 3: Product Search */}
      {activeTab === 'search' && (
        <div className="mt-6 space-y-6">
          <div className="fs-card p-6">
            <h2 className="text-lg font-bold">Search Real Products (Open Food Facts)</h2>
            <p className="mt-1 text-xs text-[var(--fs-ink-muted)]">
              Submit a search query (rate-limited to respect Open Food Facts guidelines; no
              search-as-you-type hammering).
            </p>
            <form onSubmit={handleSearch} className="mt-4 space-y-3">
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search e.g. porridge oats, hummus, sparkling water..."
                  className="flex-1 rounded-xl border border-[var(--fs-border)] bg-[var(--fs-surface-2)] px-4 py-2.5 text-sm fs-focus"
                />
                <button
                  type="submit"
                  disabled={searchLoading}
                  className="rounded-xl bg-[var(--fs-accent)] px-5 py-2.5 text-sm font-semibold text-black hover:opacity-90 disabled:opacity-60 fs-focus"
                >
                  {searchLoading ? 'Searching...' : 'Search'}
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={ukOnly}
                    onChange={(e) => setUkOnly(e.target.checked)}
                  />
                  <span>United Kingdom products only</span>
                </label>
                <label className="flex items-center gap-2">
                  <span>NOVA:</span>
                  <select
                    value={novaFilter}
                    onChange={(e) => setNovaFilter(e.target.value)}
                    className="rounded-lg border border-[var(--fs-border)] bg-[var(--fs-surface-2)] px-2 py-1"
                  >
                    <option value="all">All groups</option>
                    <option value="1">NOVA 1</option>
                    <option value="2">NOVA 2</option>
                    <option value="3">NOVA 3</option>
                    <option value="4">NOVA 4</option>
                  </select>
                </label>
                <label className="flex items-center gap-2">
                  <span>Max sugar (g/100g):</span>
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    value={maxSugars}
                    onChange={(e) => setMaxSugars(e.target.value)}
                    placeholder="Any"
                    className="w-20 rounded-lg border border-[var(--fs-border)] bg-[var(--fs-surface-2)] px-2 py-1"
                  />
                </label>
              </div>
            </form>
            {searchError && <p className="mt-3 text-xs text-[var(--fs-red)]">{searchError}</p>}
          </div>

          {searchResults.length > 0 && (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {searchResults.map(({ product, analysis }) => (
                <Link
                  key={product.barcode}
                  href={`/product/${product.barcode}`}
                  className="fs-card flex flex-col justify-between p-4 hover:border-[var(--fs-accent)]"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono text-[var(--fs-ink-muted)]">{product.barcode}</span>
                      <span className="rounded-md bg-[var(--fs-accent-soft)] px-2 py-0.5 font-bold text-[var(--fs-accent)]">
                        {analysis.overallScore !== null ? `${analysis.overallScore}/100` : 'Insufficient'}
                      </span>
                    </div>
                    <h3 className="mt-2 font-bold line-clamp-2">
                      {product.productName ?? 'Unnamed Product'}
                    </h3>
                    <p className="text-xs text-[var(--fs-ink-muted)]">{product.brands ?? 'Unknown brand'}</p>
                  </div>
                  <div className="mt-3 flex items-center justify-between text-xs text-[var(--fs-ink-muted)]">
                    <span>{analysis.nova.group ? `NOVA ${analysis.nova.group}` : 'NOVA ?'}</span>
                    <span className="font-semibold text-[var(--fs-accent)]">Inspect →</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 4: History & Saved */}
      {activeTab === 'history' && (
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <div className="fs-card p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">Recent Scan History</h2>
              {history.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    clearScanHistory();
                    setHistory([]);
                  }}
                  className="inline-flex items-center gap-1 text-xs text-[var(--fs-red)] hover:underline"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Clear all</span>
                </button>
              )}
            </div>
            {history.length > 0 ? (
              <ul className="mt-4 space-y-2.5">
                {history.map((item) => (
                  <li
                    key={item.barcode}
                    className="fs-surface-2 flex items-center justify-between gap-3 rounded-xl p-3.5"
                  >
                    <Link href={`/product/${item.barcode}`} className="min-w-0 flex-1">
                      <div className="truncate text-sm font-semibold hover:text-[var(--fs-accent)]">
                        {item.productName}
                      </div>
                      <div className="text-xs text-[var(--fs-ink-muted)]">
                        <span className="font-mono">{item.barcode}</span> ·{' '}
                        {new Date(item.scannedAt).toLocaleDateString()}
                      </div>
                    </Link>
                    <div className="flex items-center gap-2">
                      <span className="rounded-md bg-[var(--fs-accent-soft)] px-2 py-0.5 text-xs font-bold text-[var(--fs-accent)]">
                        {item.overallScore !== null ? `${item.overallScore}/100` : 'N/A'}
                      </span>
                      <button
                        type="button"
                        aria-label={`Delete ${item.productName} from history`}
                        onClick={() => setHistory(deleteHistoryItem(item.barcode))}
                        className="p-1 text-[var(--fs-ink-muted)] hover:text-[var(--fs-red)]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 text-sm text-[var(--fs-ink-muted)]">
                No scans recorded on this browser yet.
              </p>
            )}
          </div>

          <div className="fs-card p-6">
            <h2 className="text-lg font-bold">Saved Favourites</h2>
            {favourites.length > 0 ? (
              <ul className="mt-4 space-y-2.5">
                {favourites.map((fav) => (
                  <li
                    key={fav.barcode}
                    className="fs-surface-2 flex items-center justify-between gap-3 rounded-xl p-3.5"
                  >
                    <Link href={`/product/${fav.barcode}`} className="min-w-0 flex-1">
                      <div className="truncate text-sm font-semibold hover:text-[var(--fs-accent)]">
                        {fav.productName}
                      </div>
                      <div className="font-mono text-xs text-[var(--fs-ink-muted)]">{fav.barcode}</div>
                    </Link>
                    <Link
                      href={`/compare?a=${encodeURIComponent(fav.barcode)}`}
                      className="rounded-lg border border-[var(--fs-border)] px-2.5 py-1 text-xs font-semibold hover:border-[var(--fs-accent)]"
                    >
                      Compare
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-4 text-sm text-[var(--fs-ink-muted)]">
                Save any product from its report page to compare or revisit it quickly.
              </p>
            )}
          </div>
        </div>
      )}

      {/* TAB 5: Personal Profile & Local Backup */}
      {activeTab === 'profile' && (
        <div id="profile" className="mt-6 grid gap-6 lg:grid-cols-2">
          <div className="fs-card p-6">
            <h2 className="text-lg font-bold">Personal Food Profile (On-Device Only)</h2>
            <p className="mt-1 text-xs text-[var(--fs-ink-muted)]">
              Never uploaded or shared. Used only to highlight personal compatibility alongside
              objective product scores.
            </p>

            <div className="mt-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--fs-ink-muted)]">
                Allergens to Flag (UK 14)
              </h3>
              <div className="mt-2 flex flex-wrap gap-2">
                {ukAllergens.map((a) => {
                  const active = profile.excludedAllergens.includes(a.id);
                  return (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => toggleAllergen(a.id)}
                      className={`rounded-lg border px-2.5 py-1 text-xs font-medium fs-focus ${
                        active
                          ? 'border-rose-500/60 bg-rose-500/20 text-rose-200'
                          : 'border-[var(--fs-border)] bg-[var(--fs-surface-2)] text-[var(--fs-ink-muted)]'
                      }`}
                    >
                      {a.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-5 space-y-2.5 text-sm">
              {[
                { key: 'vegetarianOnly', label: 'Flag non-vegetarian ingredients' },
                { key: 'veganOnly', label: 'Flag non-vegan ingredients' },
                { key: 'avoidSeedOils', label: 'Flag seed oils (sunflower, rapeseed, soybean, corn, cottonseed, grapeseed)' },
                { key: 'avoidPalmOil', label: 'Flag palm oil' },
                { key: 'avoidArtificialSweeteners', label: 'Flag artificial / intense sweeteners' },
              ].map((toggle) => (
                <label key={toggle.key} className="flex items-center gap-2.5">
                  <input
                    type="checkbox"
                    checked={Boolean(profile[toggle.key as keyof PersonalFoodProfile])}
                    onChange={(e) =>
                      updateProfile({ ...profile, [toggle.key]: e.target.checked })
                    }
                  />
                  <span>{toggle.label}</span>
                </label>
              ))}
            </div>

            <div className="mt-5">
              <label htmlFor="custom-exclude" className="block text-xs font-semibold">
                Custom Ingredients to Flag (comma-separated)
              </label>
              <div className="mt-1 flex gap-2">
                <input
                  id="custom-exclude"
                  type="text"
                  value={customExcludeInput}
                  onChange={(e) => setCustomExcludeInput(e.target.value)}
                  placeholder="e.g. caffeine, msg, garlic"
                  className="flex-1 rounded-lg border border-[var(--fs-border)] bg-[var(--fs-surface-2)] px-3 py-2 text-sm fs-focus"
                />
                <button
                  type="button"
                  onClick={() => {
                    const terms = customExcludeInput
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean);
                    updateProfile({
                      ...profile,
                      excludedIngredients: Array.from(
                        new Set([...profile.excludedIngredients, ...terms]),
                      ),
                    });
                    setCustomExcludeInput('');
                  }}
                  className="rounded-lg bg-[var(--fs-accent)] px-3.5 py-2 text-xs font-semibold text-black"
                >
                  Add
                </button>
              </div>
              {profile.excludedIngredients.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {profile.excludedIngredients.map((term) => (
                    <button
                      key={term}
                      type="button"
                      onClick={() =>
                        updateProfile({
                          ...profile,
                          excludedIngredients: profile.excludedIngredients.filter(
                            (t) => t !== term,
                          ),
                        })
                      }
                      className="rounded-md border border-[var(--fs-border)] bg-[var(--fs-surface-2)] px-2 py-0.5 text-xs hover:border-rose-400"
                    >
                      {term} ×
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="fs-card p-6">
            <h2 className="text-lg font-bold">Local Backup &amp; Restore</h2>
            <p className="mt-1 text-xs text-[var(--fs-ink-muted)]">
              Export your personal food profile, scan history, and favourites as a validated JSON file
              without creating a cloud account.
            </p>
            <div className="mt-5 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={handleExportBackup}
                className="inline-flex items-center gap-2 rounded-xl bg-[var(--fs-accent)] px-4 py-2.5 text-sm font-semibold text-black hover:opacity-90 fs-focus"
              >
                <Download className="h-4 w-4" />
                <span>Export Backup JSON</span>
              </button>

              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[var(--fs-border)] bg-[var(--fs-surface-2)] px-4 py-2.5 text-sm font-semibold hover:border-[var(--fs-accent)]">
                <Upload className="h-4 w-4 text-[var(--fs-accent)]" />
                <span>Restore Backup JSON</span>
                <input
                  type="file"
                  accept="application/json,.json"
                  onChange={handleImportBackup}
                  className="sr-only"
                />
              </label>
            </div>
            {backupMessage && (
              <p className="mt-3 text-xs text-[var(--fs-accent)]">{backupMessage}</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
