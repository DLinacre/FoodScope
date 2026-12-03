# FoodScope Scoring & Evidence Methodology (`foodscope-score-v1`, v1.0.0)

FoodScope evaluates packaged foods and drinks using transparent, deterministic, machine-readable rules defined in [`packages/core/methodology/scoring-v1.json`](../packages/core/methodology/scoring-v1.json) and shared verbatim between the Next.js web platform and the native Android app (`site.lin4cre.foodscope`).

## 1. Core Scientific Principles

1. **No fabricated scores**: If required per-100g nutrition fields (`energy`, `saturated fat`, `sugars`, `salt/sodium`, `protein`) OR both `ingredientsText` and `novaGroup` are absent, FoodScope returns `"Insufficient data for a reliable FoodScope Score."` (`calculable = false`, `overallScore = null`).
2. **Strict domain separation**:
   - **Nutritional Quality (0–70 points)**: UK Nutrient Profiling Model 2004/2005 (Department of Health / FSA).
   - **Processing Level (0–20 points)**: NOVA Groups 1–4 using source classification or explicit ultra-processing markers (never ingredient count alone).
   - **Additive Regulatory & Evidence Context (0–10 points)**: UK Food Standards Agency (GB) / EU & Northern Ireland status and EFSA OpenFoodTox toxicological reference values.
   - **14 UK Regulated Allergens**: Shown prominently with declared vs inferred vs precautionary ("may contain") separation; never folded into the 0–100 score.
   - **Personal Food Profile & Seed-Oil Preferences**: User-configured exclusions (allergens, vegan/vegetarian, seed oils, palm oil, sweeteners, sugar/salt limits) generate local compatibility flags without distorting the objective FoodScope Score.
   - **Laboratory Contaminants**: Barcode lookups cannot measure batch-level heavy metals, microplastics, mycotoxins, or pesticides. Product pages explicitly state `"No product-specific laboratory data available."` unless backed by a traceable laboratory report.

## 2. Score Weighting (100 Points Total)

| Pillar | Weight | Basis |
| --- | --- | --- |
| Nutritional Profile | 0–70 | UK NPM 2004/2005 net score mapped from `[-15, +34]` linearly |
| Food Processing (NOVA) | 0–20 | NOVA 1 = 20, NOVA 2 = 16, NOVA 3 = 10, NOVA 4 = 0 |
| Additive Regulatory Context | 0–10 | Starts at 10; deductions per detected tier (`low_concern`: 0, `moderate_scientific_note`: -2, `high_regulatory_note`: -4, `unassessed_in_local_register`: -1) |

### UK NPM Protein Cap Rule

Consistent with Department of Health 2011 guidance, if a product scores **11 or more A-points** and **fewer than 5 fruit, vegetable & nut (FVN) C-points**, protein points are excluded from C-points (`proteinApplied = false`).

### FoodScope Score Bands

- **80–100**: Strong Nutritional & Processing Profile
- **65–79**: Generally Favourable Profile
- **45–64**: Mixed Profile — Check Details
- **25–44**: Less Favourable — Occasional Choice
- **0–24**: Poor Nutritional / Ultra-Processed Profile

## 3. Cross-Platform Parity

Both TypeScript (`packages/core/tests/core.test.ts`) and Kotlin (`android/app/src/test/java/site/lin4cre/foodscope/core/CoreParityTest.kt`) run against the identical canonical fixture file `packages/core/tests/parity-fixtures.json`. Run `npm run sync:assets` whenever `packages/core` JSON files change.
