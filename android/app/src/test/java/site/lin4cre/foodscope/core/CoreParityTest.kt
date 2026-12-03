package site.lin4cre.foodscope.core

import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test

@Serializable
data class ParityFixtureInput(
    val barcode: String,
    val productName: String? = null,
    val ingredientsText: String? = null,
    val additivesTags: List<String> = emptyList(),
    val allergensTags: List<String> = emptyList(),
    val tracesTags: List<String> = emptyList(),
    val novaGroupFromSource: Int? = null,
    val isBeverage: Boolean = false,
    val nutriments: NutrimentValuesPer100g,
)

@Serializable
data class ParityFixtureExpected(
    val calculable: Boolean,
    val npmNetScore: Int? = null,
    val nutritionScore: Int? = null,
    val processingScore: Int? = null,
    val additiveContextScore: Int? = null,
    val overallScore: Int? = null,
    val novaGroup: Int? = null,
    val detectedAdditivesCount: Int,
    val declaredAllergenIds: List<String>,
)

@Serializable
data class ParityFixtureCase(
    val id: String,
    val description: String,
    val input: ParityFixtureInput,
    val expected: ParityFixtureExpected,
)

@Serializable
data class ParityFixturesBundle(
    val version: String,
    val cases: List<ParityFixtureCase>,
)

class CoreParityTest {
    private lateinit var engine: FoodScopeEngine
    private lateinit var fixtures: ParityFixturesBundle

    private fun openCoreResource(name: String) =
        requireNotNull(this::class.java.classLoader?.getResourceAsStream("core/$name")) {
            "Missing test resource core/$name — run node scripts/sync-core-assets.mjs"
        }

    @Before
    fun setup() {
        val datasets = CoreDatasets.fromStreams(
            scoringStream = openCoreResource("scoring-v1.json"),
            additivesStream = openCoreResource("additives-gb-efsa.json"),
            ingredientsStream = openCoreResource("ingredients-intelligence.json"),
            contaminantsStream = openCoreResource("contaminants-research.json"),
            sourcesStream = openCoreResource("sources-manifest.json"),
        )
        engine = FoodScopeEngine(datasets)
        val json = Json { ignoreUnknownKeys = true }
        fixtures = json.decodeFromString(
            openCoreResource("parity-fixtures.json").bufferedReader().readText(),
        )
    }

    @Test
    fun passesAllCanonicalCrossPlatformParityFixtures() {
        assertTrue(fixtures.cases.isNotEmpty())
        for (fixture in fixtures.cases) {
            val normalizedProduct = NormalizedProduct(
                barcode = fixture.input.barcode,
                productName = fixture.input.productName,
                isBeverage = fixture.input.isBeverage,
                ingredientsText = fixture.input.ingredientsText,
                parsedIngredients = engine.splitIngredientList(fixture.input.ingredientsText ?: ""),
                additivesTags = fixture.input.additivesTags,
                allergensTags = fixture.input.allergensTags,
                tracesTags = fixture.input.tracesTags,
                novaGroupFromSource = fixture.input.novaGroupFromSource,
                nutriments = fixture.input.nutriments,
                source = ProductSourceMetadata(
                    sourceName = "Parity Fixture",
                    sourceRecordUrl = "https://world.openfoodfacts.org/product/${fixture.input.barcode}",
                    fetchedAtIso = "2026-12-03T00:00:00Z",
                    dataCompletenessState = "complete",
                ),
            )
            val result = engine.evaluateProduct(normalizedProduct)
            assertEquals("${fixture.id}: calculable", fixture.expected.calculable, result.calculable)
            assertEquals("${fixture.id}: npmNetScore", fixture.expected.npmNetScore, result.npm.netScore)
            assertEquals("${fixture.id}: nutritionScore", fixture.expected.nutritionScore, result.components.nutritionScore)
            assertEquals("${fixture.id}: processingScore", fixture.expected.processingScore, result.components.processingScore)
            assertEquals("${fixture.id}: additiveContextScore", fixture.expected.additiveContextScore, result.components.additiveContextScore)
            assertEquals("${fixture.id}: overallScore", fixture.expected.overallScore, result.overallScore)
            assertEquals("${fixture.id}: novaGroup", fixture.expected.novaGroup, result.nova.group)
            assertEquals("${fixture.id}: additivesCount", fixture.expected.detectedAdditivesCount, result.additives.size)
            assertEquals(
                "${fixture.id}: declaredAllergenIds",
                fixture.expected.declaredAllergenIds,
                result.allergens.declared.map { it.id },
            )
        }
    }

    @Test
    fun validatesAndNormalizesBarcodesIdenticallyToWeb() {
        val ean13 = BarcodeUtils.validateAndNormalizeBarcode("3017620422003")
        assertTrue(ean13.valid)
        assertEquals(BarcodeFormat.EAN_13, ean13.format)

        val upce = BarcodeUtils.validateAndNormalizeBarcode("04210007")
        assertTrue(upce.valid)
        assertEquals(BarcodeFormat.UPC_E, upce.format)
        assertEquals("0042000001007", upce.normalized)

        val bad = BarcodeUtils.validateAndNormalizeBarcode("3017620422004")
        assertFalse(bad.valid)
    }

    @Test
    fun keepsSeedOilPreferencesSeparateFromScoreAndParsesOcrLabels() {
        val baseNutrients = NutrimentValuesPer100g(
            energyKj = 1600.0,
            saturatedFatG = 1.0,
            sugarsG = 1.0,
            saltG = 0.2,
            proteinsG = 8.0,
            fiberG = 5.0,
            fruitsVegetablesNutsPercent = 20.0,
        )
        val oliveProduct = NormalizedProduct(
            barcode = "5000000000017",
            productName = "Olive Oil Crackers",
            ingredientsText = "Wheat flour, extra virgin olive oil, sea salt.",
            nutriments = baseNutrients,
            source = ProductSourceMetadata("Test", "https://example.org", fetchedAtIso = "2026-12-03T00:00:00Z"),
        )
        val sunflowerProduct = oliveProduct.copy(
            ingredientsText = "Wheat flour, sunflower oil, sea salt.",
        )

        val oliveEval = engine.evaluateProduct(oliveProduct)
        val sunflowerEval = engine.evaluateProduct(sunflowerProduct)
        assertEquals(oliveEval.overallScore, sunflowerEval.overallScore)

        val profile = PersonalFoodProfile(avoidSeedOils = true)
        val sunflowerCompat = engine.evaluateProfileCompatibility(sunflowerProduct, sunflowerEval, profile)
        assertEquals("caution_or_mismatch", sunflowerCompat.status)
        assertTrue(sunflowerCompat.flags.any { it.type == "oil_preference" })

        val ocr = engine.parseIngredientLabelText(
            "Ingredients: Rolled oats, sunflower oil, sugar, E322. Typical values per 100g: Energy 1650 kJ / 392 kcal, Saturates 1.5 g, Sugars 8.2 g, Salt 0.4 g, Protein 9.5 g",
        )
        assertTrue(ocr.detectedENumbers.contains("E322"))
        assertEquals(1650.0, ocr.extractedNutritionPer100g.energyKj)
        assertEquals(8.2, ocr.extractedNutritionPer100g.sugarsG)
    }
}
