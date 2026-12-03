<p align="center">
  <img src="docs/banner.svg" alt="LIN4CRE FoodScope Banner" width="100%" />
</p>

# LIN4CRE FoodScope

**Free, privacy-first, open-source food scanner, ingredient intelligence, and evidence-based scoring platform for Web (PWA) and Native Android (`site.lin4cre.foodscope`).**

No accounts. No paywalls. No ads. No tracking. No fabricated scores or synthetic laboratory claims.

## Key Capabilities

- **Live Barcode & On-Device Label OCR**:
  - **Web / PWA**: ZXing live camera & image barcode decoding (`EAN-13`, `EAN-8`, `UPC-A`, `UPC-E`, `GTIN-14`) + client-side Tesseract.js OCR with editable correction.
  - **Native Android**: CameraX (`PreviewView` + `ImageAnalysis`) + bundled Google ML Kit Barcode Scanning & Text Recognition OCR, torch toggle, zoom slider, gallery scanning, Room offline cache, DataStore preferences, and WorkManager refresh.
- **Transparent Scoring (`foodscope-score-v1`, v1.0.0)**:
  - **0–70 Nutrition**: UK Nutrient Profiling Model (2004/2005), including the official 11-A-point protein cap rule.
  - **0–20 Processing**: NOVA Groups 1–4 using source classification or explicit ultra-processing markers (never ingredient count alone).
  - **0–10 Additive Context**: UK FSA Regulated Products Register (Great Britain), NI/EU Windsor Framework distinctions (e.g., E171), and EFSA OpenFoodTox toxicological reference values (ADIs).
  - **Honest Missing Data**: Returns `"Insufficient data for a reliable FoodScope Score."` whenever core nutrients or ingredient/NOVA context are missing.
- **14 UK Regulated Allergens & Personal Food Profile**:
  - Highlights declared allergens, ingredient-inferred matches, and precautionary (`"may contain"`) warnings separately from the objective score.
  - Personal exclusions for seed oils, palm oil, sweeteners, vegetarian/vegan rules, custom keywords, and sugar/salt limits stay strictly local (`localStorage` on Web, Room + DataStore on Android) with portable JSON backup export/import.
- **Strict Contaminant & Lab-Data Boundary**:
  - Never extrapolates general heavy-metal, microplastic, or pesticide studies to retail products; displays `"No product-specific laboratory data available."` unless backed by a traceable lab report.

## Quick Start

### Web & API (Node.js 20+)

```bash
npm install
npm run sync:assets
npm run dev
```

Windows 11 PowerShell:

```powershell
.\scripts\dev.ps1
.\scripts\verify.ps1
```

### Native Android (`site.lin4cre.foodscope`)

Requires JDK 17, Android SDK (`platforms;android-36`, `build-tools;35.0.0`), and Gradle 8.11.1:

```powershell
.\scripts\android-build.ps1 -Mode all
```

See [`docs/ANDROID_BUILD.md`](docs/ANDROID_BUILD.md) for unsigned vs keystore-signed release details.

## Verification & Parity

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

Both Web (Vitest) and Android (`CoreParityTest.kt`) verify identical outputs against [`packages/core/tests/parity-fixtures.json`](packages/core/tests/parity-fixtures.json).

## Documentation

- [`docs/METHODOLOGY.md`](docs/METHODOLOGY.md) — Scoring formula, UK NPM, NOVA, and missing-data rules
- [`docs/ANDROID_BUILD.md`](docs/ANDROID_BUILD.md) — Native Android build & signing guide
- [`docs/DATA_SOURCES_AND_LICENSES.md`](docs/DATA_SOURCES_AND_LICENSES.md) — Open Food Facts (ODbL), UK FSA (OGL 3), EFSA OpenFoodTox (CC BY 4.0)
- [`docs/PRIVACY_AND_SECURITY.md`](docs/PRIVACY_AND_SECURITY.md) — Privacy architecture & allergen safety notice
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — Monorepo structure

## Licence

Source code is open-source under the MIT Licence. Product data from Open Food Facts is subject to ODbL v1.0 / DbCL v1.0 / CC BY-SA 3.0; UK FSA & UK NPM materials under OGL v3.0; EFSA OpenFoodTox under CC BY 4.0.
