package site.lin4cre.foodscope.core

import kotlinx.serialization.json.Json
import java.io.InputStream
import java.util.Locale
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

class CoreDatasets(
    val methodology: MethodologyConfig,
    val additivesDataset: AdditivesDataset,
    val ingredientsDataset: IngredientsDataset,
    val contaminantsDataset: ContaminantsDataset,
    val sourcesManifest: SourcesManifest,
) {
    companion object {
        val json = Json {
            ignoreUnknownKeys = true
            isLenient = true
        }

        fun fromStreams(
            scoringStream: InputStream,
            additivesStream: InputStream,
            ingredientsStream: InputStream,
            contaminantsStream: InputStream,
            sourcesStream: InputStream,
        ): CoreDatasets {
            return CoreDatasets(
                methodology = json.decodeFromString(scoringStream.bufferedReader().readText()),
                additivesDataset = json.decodeFromString(additivesStream.bufferedReader().readText()),
                ingredientsDataset = json.decodeFromString(ingredientsStream.bufferedReader().readText()),
                contaminantsDataset = json.decodeFromString(contaminantsStream.bufferedReader().readText()),
                sourcesManifest = json.decodeFromString(sourcesStream.bufferedReader().readText()),
            )
        }
    }
}

class FoodScopeEngine(val datasets: CoreDatasets) {
    private val methodology = datasets.methodology
    private val additivesByCode = HashMap<String, AdditiveRecord>()
    private val additivesBySlug = HashMap<String, AdditiveRecord>()

    init {
        for (item in datasets.additivesDataset.additives) {
            additivesByCode[normalizeENumberCode(item.eNumber)] = item
            additivesBySlug[item.slug.lowercase(Locale.ROOT)] = item
            item.offTag?.let { tag ->
                additivesByCode[normalizeENumberCode(tag.replace(Regex("^en:", RegexOption.IGNORE_CASE), ""))] = item
            }
        }
    }

    fun normalizeENumberCode(raw: String): String {
        val cleaned = raw.trim()
            .replace(Regex("^en:", RegexOption.IGNORE_CASE), "")
            .replace(Regex("\\s+"), "")
            .uppercase(Locale.ROOT)
        val match = Regex("^E(\\d{3,4}[A-Z]?)$").matchEntire(cleaned)
        return if (match != null) "E${match.groupValues[1]}" else cleaned
    }

    fun extractENumbersFromText(text: String): List<String> {
        if (text.isBlank()) return emptyList()
        val found = LinkedHashSet<String>()
        val regex = Regex("\\bE[\\s-]?(\\d{3,4}[a-z]?)\\b", RegexOption.IGNORE_CASE)
        for (match in regex.findAll(text)) {
            found.add(normalizeENumberCode("E${match.groupValues[1]}"))
        }
        return found.toList()
    }

    fun getAdditiveByCode(code: String): AdditiveRecord? {
        val normalized = normalizeENumberCode(code)
        return additivesByCode[normalized]
            ?: additivesByCode[normalized.replace(Regex("[A-Z]$"), "")]
    }

    fun resolveAdditives(additivesTags: List<String>, ingredientsText: String?): List<DetectedAdditive> {
        val result = LinkedHashMap<String, DetectedAdditive>()
        val codePattern = Regex("^E\\d{3,4}[A-Z]?$")

        fun registerCode(rawCode: String, matchedFrom: String) {
            val code = normalizeENumberCode(rawCode)
            if (!codePattern.matches(code) || result.containsKey(code)) return
            val record = getAdditiveByCode(code)
            if (record != null) {
                result[code] = DetectedAdditive(
                    code = record.eNumber,
                    name = record.name,
                    slug = record.slug,
                    category = record.category,
                    scoringTier = record.scoringTier,
                    gbStatus = record.gbStatus,
                    niEuStatus = record.niEuStatus,
                    efsaAdiLabel = record.efsaAdiLabel,
                    evidenceClassification = record.evidenceClassification,
                    scientificSummary = record.scientificSummary,
                    allergenNote = record.allergenNote,
                    dietaryNotes = record.dietaryNotes,
                    matchedFrom = matchedFrom,
                )
            } else {
                result[code] = DetectedAdditive(
                    code = code,
                    name = "$code (not yet detailed in local register)",
                    slug = null,
                    category = "other",
                    scoringTier = "unassessed_in_local_register",
                    gbStatus = "Check UK FSA Regulated Products Register",
                    niEuStatus = "Check EU Food Additives Database",
                    efsaAdiLabel = "Not in bundled subset — check EFSA OpenFoodTox",
                    evidenceClassification = "insufficient",
                    scientificSummary = "Detected on product record or label, but full monograph is not yet included in the local curated register.",
                    allergenNote = null,
                    dietaryNotes = null,
                    matchedFrom = matchedFrom,
                )
            }
        }

        for (tag in additivesTags) {
            registerCode(tag, "source_tag")
        }
        if (!ingredientsText.isNullOrBlank()) {
            for (code in extractENumbersFromText(ingredientsText)) {
                registerCode(code, "ingredient_text")
            }
        }
        return result.values.toList()
    }

    private fun containsWholeKeyword(text: String, keyword: String): Boolean {
        val pattern = Regex("\\b${Regex.escape(keyword.lowercase(Locale.ROOT))}\\b", RegexOption.IGNORE_CASE)
        return pattern.containsMatchIn(text)
    }

    fun evaluateAllergens(
        allergensTags: List<String>,
        tracesTags: List<String>,
        ingredientsText: String?,
    ): AllergenAssessment {
        val declaredTags = allergensTags.map { it.trim().lowercase(Locale.ROOT) }.toSet()
        val traceTags = tracesTags.map { it.trim().lowercase(Locale.ROOT) }.toSet()
        val text = (ingredientsText ?: "").lowercase(Locale.ROOT)

        val mayContainMatch = Regex("may contain[:\\s]+([^.;]+)", RegexOption.IGNORE_CASE).find(text)
        val mayContainSegment = mayContainMatch?.groupValues?.getOrNull(1) ?: ""
        val mainIngredientsSegment = if (mayContainMatch != null) {
            text.substring(0, mayContainMatch.range.first)
        } else {
            text
        }

        val hasData = declaredTags.isNotEmpty() || traceTags.isNotEmpty() || !ingredientsText.isNullOrBlank()
        val declared = mutableListOf<AllergenMatch>()
        val precautionary = mutableListOf<AllergenMatch>()
        val inferred = mutableListOf<AllergenMatch>()

        for (allergen in methodology.ukAllergens) {
            val isDeclaredTag = declaredTags.contains(allergen.offTag.lowercase(Locale.ROOT))
            val isTraceTag = traceTags.contains(allergen.offTag.lowercase(Locale.ROOT))
            val matchedMain = allergen.keywords.filter { containsWholeKeyword(mainIngredientsSegment, it) }
            val matchedPal = allergen.keywords.filter { containsWholeKeyword(mayContainSegment, it) }

            if (isDeclaredTag) {
                val evidence = mutableListOf("Declared source allergen tag (${allergen.offTag})")
                if (matchedMain.isNotEmpty()) {
                    evidence.add("Ingredient text match: ${matchedMain.joinToString(", ")}")
                }
                declared.add(
                    AllergenMatch(
                        id = allergen.id,
                        name = allergen.name,
                        status = "declared",
                        evidence = evidence,
                    ),
                )
                continue
            }

            if (matchedMain.isNotEmpty()) {
                inferred.add(
                    AllergenMatch(
                        id = allergen.id,
                        name = allergen.name,
                        status = "inferred_from_ingredients",
                        evidence = listOf("Inferred from ingredients text: ${matchedMain.joinToString(", ")}"),
                    ),
                )
            }

            if (isTraceTag || matchedPal.isNotEmpty()) {
                val evidence = mutableListOf<String>()
                if (isTraceTag) evidence.add("Declared trace tag (${allergen.offTag})")
                if (matchedPal.isNotEmpty()) {
                    evidence.add("Precautionary statement match: ${matchedPal.joinToString(", ")}")
                }
                precautionary.add(
                    AllergenMatch(
                        id = allergen.id,
                        name = allergen.name,
                        status = "precautionary_pal",
                        evidence = evidence,
                    ),
                )
            }
        }

        val disclaimer = if (hasData) {
            "Absence of a listed allergen does NOT guarantee a product is allergen-free. Crowd-sourced databases may omit precautionary (\"may contain\") statements or recipe changes. Always read the physical label."
        } else {
            "No allergen or ingredient data is available for this product record. Cannot confirm allergen status—always check physical product packaging."
        }

        return AllergenAssessment(
            hasIngredientsOrAllergenData = hasData,
            declared = declared,
            precautionary = precautionary,
            inferred = inferred,
            disclaimer = disclaimer,
        )
    }

    fun detectOilsInIngredients(ingredientsText: String?): List<DetectedOil> {
        if (ingredientsText.isNullOrBlank()) return emptyList()
        val lower = ingredientsText.lowercase(Locale.ROOT)
        val detected = mutableListOf<DetectedOil>()
        for (oil in methodology.seedAndVegetableOils) {
            val hit = oil.keywords.firstOrNull { containsWholeKeyword(lower, it) }
            if (hit != null) {
                detected.add(
                    DetectedOil(
                        id = oil.id,
                        name = oil.name,
                        isSeedOil = oil.isSeedOil,
                        matchedKeyword = hit,
                    ),
                )
            }
        }
        return detected
    }

    fun classifyNovaProcessing(
        novaGroupFromSource: Int?,
        ingredientsText: String?,
        parsedIngredients: List<String>,
        additives: List<DetectedAdditive>,
    ): NovaAssessment {
        val novaLabels = mapOf(
            1 to "NOVA 1 — Unprocessed or minimally processed foods",
            2 to "NOVA 2 — Processed culinary ingredients",
            3 to "NOVA 3 — Processed foods",
            4 to "NOVA 4 — Ultra-processed food and drink products",
        )
        val lower = (ingredientsText ?: "").lowercase(Locale.ROOT)
        val markersDetected = mutableListOf<String>()

        for (marker in methodology.novaMarkers.group4Markers) {
            if (lower.contains(marker.lowercase(Locale.ROOT))) {
                markersDetected.add(marker)
            }
        }
        val group4Categories = methodology.novaMarkers.group4AdditiveCategories.toSet()
        for (additive in additives) {
            if (group4Categories.contains(additive.category)) {
                markersDetected.add("${additive.code} (${additive.category.replace('_', ' ')})")
            }
        }

        if (novaGroupFromSource != null && novaGroupFromSource in 1..4) {
            val explanation = when (novaGroupFromSource) {
                4 -> if (markersDetected.isNotEmpty()) {
                    "Classified as NOVA Group 4 by Open Food Facts, supported by ultra-processing markers: ${markersDetected.take(6).joinToString(", ")}."
                } else {
                    "Classified as NOVA Group 4 (ultra-processed) by Open Food Facts based on industrial formulation indicators."
                }
                3 -> "Classified as NOVA Group 3 (processed food) by Open Food Facts — whole foods combined with culinary ingredients such as salt, sugar, oil, or fermentation."
                2 -> "Classified as NOVA Group 2 (processed culinary ingredient) by Open Food Facts — extracted oils, fats, flours, sugars, or salt."
                else -> "Classified as NOVA Group 1 (unprocessed or minimally processed food) by Open Food Facts."
            }
            return NovaAssessment(
                group = novaGroupFromSource,
                label = novaLabels.getValue(novaGroupFromSource),
                source = "open_food_facts",
                markersDetected = markersDetected,
                explanation = explanation,
            )
        }

        if (ingredientsText.isNullOrBlank()) {
            return NovaAssessment(
                group = null,
                label = "NOVA Classification Unavailable",
                source = "unavailable",
                markersDetected = emptyList(),
                explanation = "Insufficient ingredient data to classify NOVA processing level. FoodScope does not guess processing group without ingredients.",
            )
        }

        if (markersDetected.isNotEmpty()) {
            return NovaAssessment(
                group = 4,
                label = novaLabels.getValue(4),
                source = "ingredient_marker_inference",
                markersDetected = markersDetected,
                explanation = "Inferred as NOVA Group 4 because the ingredient list contains markers of industrial ultra-processing (${markersDetected.take(6).joinToString(", ")}), rather than ingredient count alone.",
            )
        }

        val count = parsedIngredients.size
        val hasGroup3Culinary = methodology.novaMarkers.group3Indicators.any { lower.contains(it) }

        if (count <= 1 && !hasGroup3Culinary) {
            return NovaAssessment(
                group = 1,
                label = novaLabels.getValue(1),
                source = "ingredient_marker_inference",
                markersDetected = emptyList(),
                explanation = "Single minimally processed ingredient with no industrial markers or culinary additives detected.",
            )
        }
        if (count == 1 && hasGroup3Culinary) {
            return NovaAssessment(
                group = 2,
                label = novaLabels.getValue(2),
                source = "ingredient_marker_inference",
                markersDetected = emptyList(),
                explanation = "Single extracted culinary ingredient (such as oil, sugar, salt, or flour).",
            )
        }
        return NovaAssessment(
            group = 3,
            label = novaLabels.getValue(3),
            source = "ingredient_marker_inference",
            markersDetected = emptyList(),
            explanation = "Multiple recognisable culinary ingredients without detected ultra-processing additives or industrial syrup/isolate markers.",
        )
    }

    private fun scoreThresholdsAscending(value: Double, thresholds: List<Double>): Int {
        var points = 0
        for (threshold in thresholds) {
            if (value > threshold) points += 1 else break
        }
        return points
    }

    fun calculateUkNutrientProfiling(
        nutriments: NutrimentValuesPer100g,
        isBeverage: Boolean,
    ): NutrientProfilingResult {
        val missing = mutableListOf<String>()
        val energyKj = nutriments.energyKj
            ?: nutriments.energyKcal?.let { ((it * 4.184) * 10.0).roundToInt() / 10.0 }
        val sodiumMg = when {
            nutriments.sodiumG != null -> nutriments.sodiumG * 1000.0
            nutriments.saltG != null -> (nutriments.saltG / 2.5) * 1000.0
            else -> null
        }

        if (energyKj == null) missing.add("energy")
        if (nutriments.saturatedFatG == null) missing.add("saturated fat")
        if (nutriments.sugarsG == null) missing.add("sugars")
        if (sodiumMg == null) missing.add("salt / sodium")
        if (nutriments.proteinsG == null) missing.add("protein")

        if (missing.isNotEmpty()) {
            return NutrientProfilingResult(
                calculable = false,
                modelName = methodology.nutrientModel.name,
                missingRequiredNutrients = missing,
                notes = listOf("Missing required nutrition fields per 100g: ${missing.joinToString(", ")}."),
            )
        }

        val aThresh = methodology.nutrientModel.aPointsThresholds
        val cThresh = methodology.nutrientModel.cPointsThresholds

        val energyPts = scoreThresholdsAscending(energyKj!!, aThresh.energyKj)
        val satFatPts = scoreThresholdsAscending(nutriments.saturatedFatG!!, aThresh.saturatedFatG)
        val sugarsPts = scoreThresholdsAscending(nutriments.sugarsG!!, aThresh.sugarsG)
        val sodiumPts = scoreThresholdsAscending(sodiumMg!!, aThresh.sodiumMg)
        val aTotal = energyPts + satFatPts + sugarsPts + sodiumPts

        val notes = mutableListOf<String>()
        var fvnPts = 0
        if (nutriments.fruitsVegetablesNutsPercent != null) {
            for (band in cThresh.fvnPercent) {
                if (nutriments.fruitsVegetablesNutsPercent > band.minExclusive) {
                    fvnPts = band.points
                    break
                }
            }
        } else {
            notes.add("Fruit, vegetable & nut percentage not declared; 0 FVN points awarded.")
        }

        val fiberPts = if (nutriments.fiberG != null) {
            scoreThresholdsAscending(nutriments.fiberG, cThresh.fiberAoacG)
        } else {
            notes.add("Dietary fibre not declared on record; 0 fibre points awarded.")
            0
        }

        val rawProteinPts = scoreThresholdsAscending(nutriments.proteinsG!!, cThresh.proteinsG)
        val proteinApplied =
            aTotal < methodology.nutrientModel.proteinCutoffAPoints ||
                fvnPts >= methodology.nutrientModel.proteinRequiresFvnPoints

        if (!proteinApplied && rawProteinPts > 0) {
            notes.add("UK NPM protein cap applied: A-points ≥ 11 without 5 fruit/veg/nut points, so protein points are excluded.")
        }

        val cTotal = fvnPts + fiberPts + if (proteinApplied) rawProteinPts else 0
        val netScore = aTotal - cTotal
        val threshold = if (isBeverage) {
            methodology.nutrientModel.drinkLessHealthyThreshold
        } else {
            methodology.nutrientModel.foodLessHealthyThreshold
        }

        return NutrientProfilingResult(
            calculable = true,
            modelName = methodology.nutrientModel.name,
            aPoints = APointsBreakdown(energyPts, satFatPts, sugarsPts, sodiumPts, aTotal),
            cPoints = CPointsBreakdown(fvnPts, fiberPts, if (proteinApplied) rawProteinPts else 0, proteinApplied, cTotal),
            netScore = netScore,
            isLessHealthy = netScore >= threshold,
            notes = notes,
        )
    }

    fun evaluateProduct(product: NormalizedProduct): FoodScopeScoreResult {
        val npm = calculateUkNutrientProfiling(product.nutriments, product.isBeverage)
        val additives = resolveAdditives(product.additivesTags, product.ingredientsText)
        val allergens = evaluateAllergens(product.allergensTags, product.tracesTags, product.ingredientsText)
        val oils = detectOilsInIngredients(product.ingredientsText)
        val parsedIngredients = if (product.parsedIngredients.isNotEmpty()) {
            product.parsedIngredients
        } else {
            splitIngredientList(product.ingredientsText ?: "")
        }
        val nova = classifyNovaProcessing(
            novaGroupFromSource = product.novaGroupFromSource,
            ingredientsText = product.ingredientsText,
            parsedIngredients = parsedIngredients,
            additives = additives,
        )

        val hasIngredientContext = !product.ingredientsText.isNullOrBlank() || nova.group != null

        var nutritionScore: Int? = null
        if (npm.calculable && npm.netScore != null) {
            val minNet = methodology.nutrientModel.netScoreRange.min
            val maxNet = methodology.nutrientModel.netScoreRange.max
            val clamped = min(maxNet, max(minNet, npm.netScore))
            val ratio = (maxNet - clamped).toDouble() / (maxNet - minNet).toDouble()
            nutritionScore = (ratio * methodology.weights.nutritionMax).roundToInt()
        }

        val processingScore = nova.group?.let { methodology.novaProcessingPoints[it.toString()] }

        var additiveContextScore: Int? = null
        if (hasIngredientContext) {
            var deductions = 0
            for (additive in additives) {
                deductions += methodology.additiveContextDeductions[additive.scoringTier] ?: 0
            }
            additiveContextScore = max(0, methodology.weights.additiveContextMax - deductions)
        }

        val calculable = nutritionScore != null && processingScore != null && additiveContextScore != null
        val overallScore = if (calculable) {
            max(0, min(100, nutritionScore!! + processingScore!! + additiveContextScore!!))
        } else {
            null
        }

        val band = overallScore?.let { score ->
            methodology.scoreBands.firstOrNull { score in it.min..it.max }
        }

        val positives = mutableListOf<String>()
        val concerns = mutableListOf<String>()
        val missingDataNotes = npm.notes.toMutableList()

        if (!hasIngredientContext) {
            missingDataNotes.add("Ingredients list and NOVA processing group are missing from this record.")
        }
        if (product.source.missingFields.isNotEmpty()) {
            missingDataNotes.add("Missing source fields: ${product.source.missingFields.joinToString(", ")}.")
        }

        if (npm.calculable) {
            product.nutriments.sugarsG?.let { sugars ->
                if (sugars <= 5.0) positives.add("Low sugar (${String.format(Locale.US, "%.1f", sugars)} g per 100g).")
                else if (sugars > 22.5) concerns.add("High sugar (${String.format(Locale.US, "%.1f", sugars)} g per 100g).")
            }
            product.nutriments.saturatedFatG?.let { sat ->
                if (sat <= 1.5) positives.add("Low saturated fat (${String.format(Locale.US, "%.1f", sat)} g per 100g).")
                else if (sat > 5.0) concerns.add("High saturated fat (${String.format(Locale.US, "%.1f", sat)} g per 100g).")
            }
            product.nutriments.saltG?.let { salt ->
                if (salt <= 0.3) positives.add("Low salt (${String.format(Locale.US, "%.2f", salt)} g per 100g).")
                else if (salt > 1.5) concerns.add("High salt (${String.format(Locale.US, "%.2f", salt)} g per 100g).")
            }
            product.nutriments.fiberG?.let { fiber ->
                if (fiber >= 6.0) positives.add("High dietary fibre (${String.format(Locale.US, "%.1f", fiber)} g per 100g).")
            }
            product.nutriments.proteinsG?.let { protein ->
                if (protein >= 10.0) positives.add("Source of protein (${String.format(Locale.US, "%.1f", protein)} g per 100g).")
            }
        }

        when (nova.group) {
            1 -> positives.add("Minimally processed (NOVA Group 1).")
            4 -> concerns.add("Ultra-processed formulation (NOVA Group 4).")
        }

        val flaggedAdditives = additives.filter {
            it.scoringTier == "high_regulatory_note" || it.scoringTier == "moderate_scientific_note"
        }
        if (hasIngredientContext && additives.isEmpty()) {
            positives.add("No declared food additives (E-numbers) identified.")
        }
        for (flagged in flaggedAdditives) {
            concerns.add("${flagged.code} (${flagged.name}): ${flagged.gbStatus}; EFSA: ${flagged.efsaAdiLabel}.")
        }

        val confidence = when {
            calculable && product.nutriments.fiberG != null && product.nutriments.fruitsVegetablesNutsPercent != null && !product.ingredientsText.isNullOrBlank() -> "high"
            calculable && !product.ingredientsText.isNullOrBlank() -> "medium"
            calculable || npm.calculable -> "low"
            else -> "insufficient"
        }

        return FoodScopeScoreResult(
            methodologyId = methodology.methodologyId,
            methodologyVersion = methodology.methodologyVersion,
            calculable = calculable,
            statusMessage = if (calculable) {
                "FoodScope Score $overallScore/100 (${band?.label ?: "Evaluated"})"
            } else {
                "Insufficient data for a reliable FoodScope Score."
            },
            overallScore = overallScore,
            band = band?.let { ScoreBandResult(it.id, it.label) },
            confidence = confidence,
            dataCompleteness = product.source.dataCompletenessState,
            components = ScoreComponents(
                nutritionScore = nutritionScore,
                nutritionMax = methodology.weights.nutritionMax,
                processingScore = processingScore,
                processingMax = methodology.weights.processingMax,
                additiveContextScore = additiveContextScore,
                additiveContextMax = methodology.weights.additiveContextMax,
            ),
            npm = npm,
            nova = nova,
            additives = additives,
            allergens = allergens,
            oils = oils,
            positives = positives,
            concerns = concerns,
            missingDataNotes = missingDataNotes,
            disclaimer = methodology.disclaimer,
        )
    }

    fun splitIngredientList(text: String): List<String> {
        if (text.isBlank()) return emptyList()
        val items = mutableListOf<String>()
        val current = StringBuilder()
        var depth = 0
        for (ch in text) {
            when {
                ch == '(' || ch == '[' -> {
                    depth += 1
                    current.append(ch)
                }
                (ch == ')' || ch == ']') && depth > 0 -> {
                    depth -= 1
                    current.append(ch)
                }
                (ch == ',' || ch == ';') && depth == 0 -> {
                    val trimmed = current.toString().trim()
                    if (trimmed.isNotEmpty()) items.add(trimmed)
                    current.clear()
                }
                else -> current.append(ch)
            }
        }
        val tail = current.toString().trim()
        if (tail.isNotEmpty()) items.add(tail)
        return items
    }

    fun parseIngredientLabelText(rawOcrText: String): OcrParsedLabel {
        val normalized = rawOcrText.replace("\r", "\n").replace(Regex("[ \\t]+"), " ").trim()
        val warnings = listOf(
            "OCR extraction is automated and may misread blurred or curved packaging text. Please review and edit before trusting this analysis.",
        )

        val ingRegex = Regex(
            "ingredients?\\s*:?\\s*([\\s\\S]+?)(?=\\n\\s*(?:nutrition|nutritional|typical values|energy|allergy advice|for allergens|storage|best before|$))",
            RegexOption.IGNORE_CASE,
        )
        val ingredientsBlock = ingRegex.find(normalized)?.groupValues?.getOrNull(1)?.trim() ?: normalized
        val cleanedIngredientsText = ingredientsBlock.replace(Regex("\\n+"), " ").replace(Regex("\\s+"), " ").trim()
        val parsedIngredients = splitIngredientList(cleanedIngredientsText)
        val detectedENumbers = extractENumbersFromText(cleanedIngredientsText)
        val allergens = evaluateAllergens(emptyList(), emptyList(), normalized)

        fun extractNumber(vararg patterns: Regex): Double? {
            for (p in patterns) {
                val m = p.find(normalized)
                val rawNum = m?.groupValues?.getOrNull(1)?.replace(",", ".")
                val parsed = rawNum?.toDoubleOrNull()
                if (parsed != null && parsed >= 0.0) return parsed
            }
            return null
        }

        val nutrition = NutrimentValuesPer100g(
            energyKj = extractNumber(
                Regex("energy[\\s:]*([0-9]+(?:[.,][0-9]+)?)\\s*kJ", RegexOption.IGNORE_CASE),
                Regex("([0-9]{2,4})\\s*kJ", RegexOption.IGNORE_CASE),
            ),
            energyKcal = extractNumber(Regex("([0-9]{1,4})\\s*kcal", RegexOption.IGNORE_CASE)),
            fatG = extractNumber(Regex("\\bfat\\b(?!\\s*of\\s*which)[\\s:]*([0-9]+(?:[.,][0-9]+)?)\\s*g", RegexOption.IGNORE_CASE)),
            saturatedFatG = extractNumber(Regex("(?:saturates|saturated\\s*fat)[\\s:]*([0-9]+(?:[.,][0-9]+)?)\\s*g", RegexOption.IGNORE_CASE)),
            carbohydratesG = extractNumber(Regex("carbohydrates?[\\s:]*([0-9]+(?:[.,][0-9]+)?)\\s*g", RegexOption.IGNORE_CASE)),
            sugarsG = extractNumber(Regex("(?:of which\\s*)?sugars?[\\s:]*([0-9]+(?:[.,][0-9]+)?)\\s*g", RegexOption.IGNORE_CASE)),
            fiberG = extractNumber(Regex("(?:fibre|fiber)[\\s:]*([0-9]+(?:[.,][0-9]+)?)\\s*g", RegexOption.IGNORE_CASE)),
            proteinsG = extractNumber(Regex("proteins?[\\s:]*([0-9]+(?:[.,][0-9]+)?)\\s*g", RegexOption.IGNORE_CASE)),
            saltG = extractNumber(Regex("\\bsalt\\b[\\s:]*([0-9]+(?:[.,][0-9]+)?)\\s*g", RegexOption.IGNORE_CASE)),
        )

        return OcrParsedLabel(
            rawText = rawOcrText,
            cleanedIngredientsText = cleanedIngredientsText,
            parsedIngredients = parsedIngredients,
            detectedENumbers = detectedENumbers,
            allergens = allergens,
            extractedNutritionPer100g = nutrition,
            warnings = warnings,
        )
    }

    fun evaluateProfileCompatibility(
        product: NormalizedProduct,
        analysis: FoodScopeScoreResult,
        profile: PersonalFoodProfile,
    ): ProfileCompatibilityResult {
        val flags = mutableListOf<CompatibilityFlag>()
        val lowerIngredients = (product.ingredientsText ?: "").lowercase(Locale.ROOT)
        val hasIngredients = !product.ingredientsText.isNullOrBlank()

        for (allergenId in profile.excludedAllergens) {
            val declaredHit = analysis.allergens.declared.firstOrNull { it.id == allergenId }
            val inferredHit = analysis.allergens.inferred.firstOrNull { it.id == allergenId }
            val palHit = analysis.allergens.precautionary.firstOrNull { it.id == allergenId }
            when {
                declaredHit != null -> flags.add(
                    CompatibilityFlag("allergen", "high", "Declared allergen match: ${declaredHit.name} (${declaredHit.evidence.joinToString("; ")})."),
                )
                inferredHit != null -> flags.add(
                    CompatibilityFlag("allergen", "high", "Inferred allergen match: ${inferredHit.name} (${inferredHit.evidence.joinToString("; ")})."),
                )
                palHit != null -> flags.add(
                    CompatibilityFlag("allergen", "medium", "Precautionary allergen warning (\"may contain\"): ${palHit.name}."),
                )
            }
        }

        if (profile.excludedAllergens.isNotEmpty() && !analysis.allergens.hasIngredientsOrAllergenData) {
            flags.add(
                CompatibilityFlag("missing_data", "medium", "Cannot confirm allergen exclusions because ingredients and allergen tags are missing."),
            )
        }

        if (profile.vegetarianOnly || profile.veganOnly) {
            if (!hasIngredients && product.labelsTags.isEmpty()) {
                flags.add(
                    CompatibilityFlag("missing_data", "medium", "Cannot verify vegetarian/vegan suitability: ingredients and dietary labels are missing."),
                )
            } else {
                val isMarkedVegan = product.labelsTags.any { it.contains("vegan") }
                val nonVegHit = NON_VEGETARIAN_KEYWORDS.firstOrNull { lowerIngredients.contains(it) }
                if (nonVegHit != null) {
                    flags.add(
                        CompatibilityFlag("dietary", "high", "Contains animal-derived ingredient \"$nonVegHit\" (conflicts with vegetarian/vegan preference)."),
                    )
                } else if (profile.veganOnly && !isMarkedVegan) {
                    val nonVeganHit = NON_VEGAN_EXTRA_KEYWORDS.firstOrNull { lowerIngredients.contains(it) }
                    if (nonVeganHit != null) {
                        flags.add(CompatibilityFlag("dietary", "high", "Contains non-vegan ingredient \"$nonVeganHit\"."))
                    } else if (lowerIngredients.contains("e471")) {
                        flags.add(CompatibilityFlag("dietary", "medium", "Contains E471 (mono- and diglycerides), which can be plant or animal derived without a vegan label."))
                    }
                }
            }
        }

        if (profile.avoidSeedOils) {
            val seedOils = analysis.oils.filter { it.isSeedOil }
            if (seedOils.isNotEmpty()) {
                flags.add(
                    CompatibilityFlag("oil_preference", "info", "Contains preferred-excluded seed oil(s): ${seedOils.joinToString(", ") { it.name }}."),
                )
            } else if (!hasIngredients) {
                flags.add(CompatibilityFlag("missing_data", "info", "Cannot verify seed-oil exclusion because ingredients text is missing."))
            }
        }

        if (profile.avoidPalmOil) {
            analysis.oils.firstOrNull { it.id == "palm_oil" }?.let { palm ->
                flags.add(CompatibilityFlag("oil_preference", "info", "Contains palm oil (${palm.matchedKeyword})."))
            }
        }

        if (profile.avoidArtificialSweeteners) {
            val sweeteners = analysis.additives.filter { it.category == "sweetener" }
            if (sweeteners.isNotEmpty()) {
                flags.add(
                    CompatibilityFlag("ingredient_exclusion", "info", "Contains sweetener additive(s): ${sweeteners.joinToString(", ") { "${it.code} ${it.name}" }}."),
                )
            }
        }

        for (term in profile.excludedIngredients) {
            val clean = term.trim().lowercase(Locale.ROOT)
            if (clean.isNotEmpty() && lowerIngredients.contains(clean)) {
                flags.add(CompatibilityFlag("ingredient_exclusion", "medium", "Matches personal excluded ingredient: \"$term\"."))
            }
        }

        profile.maxSugarsPer100g?.let { maxSugars ->
            val actual = product.nutriments.sugarsG
            if (actual == null) {
                flags.add(CompatibilityFlag("missing_data", "info", "Cannot check personal sugar limit: sugars per 100g not provided."))
            } else if (actual > maxSugars) {
                flags.add(CompatibilityFlag("nutrient_limit", "medium", "Sugars (${String.format(Locale.US, "%.1f", actual)} g/100g) exceed your personal limit ($maxSugars g/100g)."))
            }
        }

        profile.maxSaltPer100g?.let { maxSalt ->
            val actual = product.nutriments.saltG
            if (actual == null) {
                flags.add(CompatibilityFlag("missing_data", "info", "Cannot check personal salt limit: salt per 100g not provided."))
            } else if (actual > maxSalt) {
                flags.add(CompatibilityFlag("nutrient_limit", "medium", "Salt (${String.format(Locale.US, "%.2f", actual)} g/100g) exceeds your personal limit ($maxSalt g/100g)."))
            }
        }

        val hasConflict = flags.any {
            it.severity == "high" ||
                (it.severity == "medium" && it.type != "missing_data") ||
                it.type == "oil_preference" ||
                it.type == "ingredient_exclusion" ||
                it.type == "nutrient_limit"
        }
        val hasMissing = flags.any { it.type == "missing_data" }

        val (status, headline) = when {
            hasConflict -> "caution_or_mismatch" to "One or more ingredients or nutrients conflict with your personal food profile."
            hasMissing -> "cannot_confirm_missing_data" to "Cannot confirm full compatibility due to missing ingredient or nutrition data."
            else -> "compatible" to "Matches your configured local preferences (based on available record data)."
        }

        return ProfileCompatibilityResult(
            status = status,
            headline = headline,
            flags = flags,
            safetyNotice = "Never rely solely on a food scanner for severe or life-threatening allergies. Always verify physical packaging and manufacturer allergen warnings directly.",
        )
    }

    companion object {
        private val NON_VEGETARIAN_KEYWORDS = listOf(
            "beef", "pork", "chicken", "turkey", "lamb", "bacon", "ham", "gelatin", "gelatine",
            "rennet", "anchovy", "fish", "salmon", "tuna", "prawn", "shrimp", "lard", "tallow",
            "suet", "carmine", "cochineal", "e120", "isinglass",
        )
        private val NON_VEGAN_EXTRA_KEYWORDS = listOf(
            "milk", "whey", "casein", "lactose", "butter", "cream", "cheese", "egg", "honey",
            "beeswax", "e901", "shellac", "e904",
        )
    }
}
