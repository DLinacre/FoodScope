package site.lin4cre.foodscope.core

import kotlinx.serialization.Serializable

@Serializable
data class MethodologyConfig(
    val methodologyId: String,
    val methodologyVersion: String,
    val publishedAt: String = "",
    val title: String = "FoodScope Score Methodology",
    val weights: WeightsConfig,
    val nutrientModel: NutrientModelConfig,
    val novaProcessingPoints: Map<String, Int>,
    val additiveContextDeductions: Map<String, Int>,
    val scoreBands: List<ScoreBandConfig>,
    val novaMarkers: NovaMarkersConfig,
    val ukAllergens: List<UkAllergenDef>,
    val seedAndVegetableOils: List<OilDef>,
    val disclaimer: String,
)

@Serializable
data class WeightsConfig(
    val nutritionMax: Int,
    val processingMax: Int,
    val additiveContextMax: Int,
)

@Serializable
data class NutrientModelConfig(
    val name: String,
    val netScoreRange: IntRangeConfig,
    val foodLessHealthyThreshold: Int,
    val drinkLessHealthyThreshold: Int,
    val proteinCutoffAPoints: Int,
    val proteinRequiresFvnPoints: Int,
    val aPointsThresholds: APointsThresholds,
    val cPointsThresholds: CPointsThresholds,
)

@Serializable
data class IntRangeConfig(val min: Int, val max: Int)

@Serializable
data class APointsThresholds(
    val energyKj: List<Double>,
    val saturatedFatG: List<Double>,
    val sugarsG: List<Double>,
    val sodiumMg: List<Double>,
)

@Serializable
data class CPointsThresholds(
    val fruitsVegetablesNutsPercent: List<FvnBandConfig>? = null,
    val fvnPercent: List<FvnBandConfig>,
    val fiberAoacG: List<Double>,
    val proteinsG: List<Double>,
)

@Serializable
data class FvnBandConfig(val minExclusive: Double, val points: Int)

@Serializable
data class ScoreBandConfig(val id: String, val label: String, val min: Int, val max: Int)

@Serializable
data class NovaMarkersConfig(
    val group4Markers: List<String>,
    val group4AdditiveCategories: List<String>,
    val group3Indicators: List<String>,
)

@Serializable
data class UkAllergenDef(
    val id: String,
    val name: String,
    val offTag: String,
    val keywords: List<String>,
)

@Serializable
data class OilDef(
    val id: String,
    val name: String,
    val isSeedOil: Boolean,
    val keywords: List<String>,
)

@Serializable
data class AdditivesDataset(
    val version: String,
    val lastReviewed: String,
    val additives: List<AdditiveRecord>,
)

@Serializable
data class AdditiveRecord(
    val eNumber: String,
    val slug: String,
    val offTag: String? = null,
    val name: String,
    val commonAliases: List<String> = emptyList(),
    val category: String,
    val functionSummary: String,
    val gbStatus: String,
    val niEuStatus: String,
    val efsaAdiLabel: String,
    val evidenceClassification: String,
    val scoringTier: String,
    val scientificSummary: String,
    val allergenNote: String? = null,
    val dietaryNotes: String? = null,
    val lastReviewed: String? = null,
)

@Serializable
data class IngredientsDataset(
    val version: String,
    val lastReviewed: String,
    val ingredients: List<IngredientRecord>,
)

@Serializable
data class ReferenceLink(val title: String, val url: String)

@Serializable
data class IngredientRecord(
    val slug: String,
    val name: String,
    val scientificName: String? = null,
    val commonAliases: List<String> = emptyList(),
    val eNumber: String? = null,
    val group: String,
    val isSeedOil: Boolean = false,
    val function: String,
    val typicalApplications: List<String> = emptyList(),
    val regulatoryStatus: String,
    val jurisdiction: String,
    val evidenceQuality: String,
    val plainEnglish: String,
    val preferenceNote: String? = null,
    val references: List<ReferenceLink> = emptyList(),
    val lastReviewed: String? = null,
)

@Serializable
data class ContaminantsDataset(
    val version: String,
    val lastReviewed: String,
    val productSpecificDefaultMessage: String,
    val policy: String,
    val contaminants: List<ContaminantRecord>,
)

@Serializable
data class ContaminantRecord(
    val slug: String,
    val name: String,
    val category: String,
    val efsaReferenceValue: String,
    val efsaYear: Int,
    val regulatoryFramework: String,
    val commonDietarySources: String,
    val summary: String,
    val evidenceClassification: String,
    val sourceName: String,
    val sourceUrl: String,
)

@Serializable
data class SourcesManifest(
    val version: String,
    val lastReviewed: String,
    val sources: List<DataSourceEntry>,
)

@Serializable
data class DataSourceEntry(
    val id: String,
    val name: String,
    val provider: String,
    val url: String,
    val apiDocsUrl: String? = null,
    val datasetUrl: String? = null,
    val licence: String,
    val licenceUrl: String? = null,
    val jurisdiction: String,
    val rateLimit: String? = null,
    val lastUpdated: String? = null,
    val limitations: String,
)

@Serializable
data class NutrimentValuesPer100g(
    val energyKj: Double? = null,
    val energyKcal: Double? = null,
    val fatG: Double? = null,
    val saturatedFatG: Double? = null,
    val carbohydratesG: Double? = null,
    val sugarsG: Double? = null,
    val fiberG: Double? = null,
    val proteinsG: Double? = null,
    val saltG: Double? = null,
    val sodiumG: Double? = null,
    val fruitsVegetablesNutsPercent: Double? = null,
)

@Serializable
data class ProductSourceMetadata(
    val sourceName: String,
    val sourceRecordUrl: String,
    val sourceLastModified: String? = null,
    val fetchedAtIso: String,
    val dataCompletenessState: String = "unknown", // complete | partial | minimal | unknown
    val missingFields: List<String> = emptyList(),
)

@Serializable
data class NormalizedProduct(
    val barcode: String,
    val productName: String? = null,
    val brand: String? = null,
    val quantity: String? = null,
    val imageUrl: String? = null,
    val categoriesTags: List<String> = emptyList(),
    val primaryCategoryTag: String? = null,
    val isBeverage: Boolean = false,
    val ingredientsText: String? = null,
    val parsedIngredients: List<String> = emptyList(),
    val additivesTags: List<String> = emptyList(),
    val allergensTags: List<String> = emptyList(),
    val tracesTags: List<String> = emptyList(),
    val labelsTags: List<String> = emptyList(),
    val novaGroupFromSource: Int? = null,
    val nutriscoreGradeFromSource: String? = null,
    val nutriments: NutrimentValuesPer100g = NutrimentValuesPer100g(),
    val source: ProductSourceMetadata,
)

@Serializable
data class APointsBreakdown(
    val energy: Int,
    val saturatedFat: Int,
    val sugars: Int,
    val sodium: Int,
    val total: Int,
)

@Serializable
data class CPointsBreakdown(
    val fruitsVegetablesNuts: Int,
    val fiber: Int,
    val protein: Int,
    val proteinApplied: Boolean,
    val total: Int,
)

@Serializable
data class NutrientProfilingResult(
    val calculable: Boolean,
    val modelName: String,
    val aPoints: APointsBreakdown? = null,
    val cPoints: CPointsBreakdown? = null,
    val netScore: Int? = null,
    val isLessHealthy: Boolean? = null,
    val missingRequiredNutrients: List<String> = emptyList(),
    val notes: List<String> = emptyList(),
)

@Serializable
data class NovaAssessment(
    val group: Int? = null,
    val label: String,
    val source: String,
    val markersDetected: List<String> = emptyList(),
    val explanation: String,
)

@Serializable
data class DetectedAdditive(
    val code: String,
    val name: String,
    val slug: String? = null,
    val category: String,
    val scoringTier: String,
    val gbStatus: String,
    val niEuStatus: String,
    val efsaAdiLabel: String,
    val evidenceClassification: String,
    val scientificSummary: String,
    val allergenNote: String? = null,
    val dietaryNotes: String? = null,
    val matchedFrom: String,
)

@Serializable
data class AllergenMatch(
    val id: String,
    val name: String,
    val status: String,
    val evidence: List<String>,
)

@Serializable
data class AllergenAssessment(
    val hasIngredientsOrAllergenData: Boolean,
    val declared: List<AllergenMatch>,
    val precautionary: List<AllergenMatch>,
    val inferred: List<AllergenMatch>,
    val disclaimer: String,
)

@Serializable
data class DetectedOil(
    val id: String,
    val name: String,
    val isSeedOil: Boolean,
    val matchedKeyword: String,
)

@Serializable
data class ScoreComponents(
    val nutritionScore: Int? = null,
    val nutritionMax: Int,
    val processingScore: Int? = null,
    val processingMax: Int,
    val additiveContextScore: Int? = null,
    val additiveContextMax: Int,
)

@Serializable
data class ScoreBandResult(val id: String, val label: String)

@Serializable
data class FoodScopeScoreResult(
    val methodologyId: String,
    val methodologyVersion: String,
    val calculable: Boolean,
    val statusMessage: String,
    val overallScore: Int? = null,
    val band: ScoreBandResult? = null,
    val confidence: String,
    val dataCompleteness: String,
    val components: ScoreComponents,
    val npm: NutrientProfilingResult,
    val nova: NovaAssessment,
    val additives: List<DetectedAdditive>,
    val allergens: AllergenAssessment,
    val oils: List<DetectedOil>,
    val positives: List<String>,
    val concerns: List<String>,
    val missingDataNotes: List<String>,
    val disclaimer: String,
)

@Serializable
data class PersonalFoodProfile(
    val excludedAllergens: List<String> = emptyList(),
    val excludedIngredients: List<String> = emptyList(),
    val vegetarianOnly: Boolean = false,
    val veganOnly: Boolean = false,
    val avoidSeedOils: Boolean = false,
    val avoidPalmOil: Boolean = false,
    val avoidArtificialSweeteners: Boolean = false,
    val maxSugarsPer100g: Double? = null,
    val maxSaltPer100g: Double? = null,
)

@Serializable
data class CompatibilityFlag(
    val type: String,
    val severity: String,
    val message: String,
)

@Serializable
data class ProfileCompatibilityResult(
    val status: String,
    val headline: String,
    val flags: List<CompatibilityFlag>,
    val safetyNotice: String,
)

@Serializable
data class OcrParsedLabel(
    val rawText: String,
    val cleanedIngredientsText: String,
    val parsedIngredients: List<String>,
    val detectedENumbers: List<String>,
    val allergens: AllergenAssessment,
    val extractedNutritionPer100g: NutrimentValuesPer100g,
    val warnings: List<String>,
)

@Serializable
data class ProductAlternative(
    val barcode: String,
    val productName: String,
    val brand: String? = null,
    val imageUrl: String? = null,
    val overallScore: Int,
    val bandLabel: String,
    val novaGroup: Int? = null,
    val reason: String,
)

@Serializable
data class ProductAnalysisReport(
    val product: NormalizedProduct,
    val analysis: FoodScopeScoreResult,
    val laboratoryFindingsStatus: String,
    val alternatives: List<ProductAlternative> = emptyList(),
)

@Serializable
data class BackupPayload(
    val schemaVersion: String = "1.0.0",
    val exportedAt: String,
    val profile: PersonalFoodProfile,
    val history: List<ProductAnalysisReport> = emptyList(),
    val favourites: List<ProductAnalysisReport> = emptyList(),
)
