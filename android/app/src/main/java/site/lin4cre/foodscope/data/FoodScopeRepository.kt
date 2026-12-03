package site.lin4cre.foodscope.data

import android.content.Context
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json
import site.lin4cre.foodscope.core.BackupPayload
import site.lin4cre.foodscope.core.BarcodeUtils
import site.lin4cre.foodscope.core.CoreDatasets
import site.lin4cre.foodscope.core.FoodScopeEngine
import site.lin4cre.foodscope.core.NormalizedProduct
import site.lin4cre.foodscope.core.NutrimentValuesPer100g
import site.lin4cre.foodscope.core.PersonalFoodProfile
import site.lin4cre.foodscope.core.ProductAlternative
import site.lin4cre.foodscope.core.ProductAnalysisReport
import site.lin4cre.foodscope.core.ProductSourceMetadata
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.TimeZone

sealed class LookupOutcome {
    data class Ready(val report: ProductAnalysisReport, val fromOfflineCache: Boolean) : LookupOutcome()
    data class Failed(val message: String) : LookupOutcome()
}

class FoodScopeRepository(context: Context) {
    private val appContext = context.applicationContext
    private val json = Json { ignoreUnknownKeys = true; encodeDefaults = true; prettyPrint = true }

    val datasets: CoreDatasets by lazy {
        CoreDatasets.fromStreams(
            scoringStream = appContext.assets.open("core/scoring-v1.json"),
            additivesStream = appContext.assets.open("core/additives-gb-efsa.json"),
            ingredientsStream = appContext.assets.open("core/ingredients-intelligence.json"),
            contaminantsStream = appContext.assets.open("core/contaminants-research.json"),
            sourcesStream = appContext.assets.open("core/sources-manifest.json"),
        )
    }

    val engine: FoodScopeEngine by lazy { FoodScopeEngine(datasets) }
    private val db = FoodScopeDatabase.getInstance(appContext)
    val prefs = ProfilePreferences(appContext)
    private val offClient = OpenFoodFactsClient()

    val historyFlow: Flow<List<ProductAnalysisReport>> = db.historyDao().observeHistory().map { rows ->
        rows.mapNotNull { runCatching { json.decodeFromString<ProductAnalysisReport>(it.reportJson) }.getOrNull() }
    }

    val favouritesFlow: Flow<List<ProductAnalysisReport>> = db.favouriteDao().observeFavourites().map { rows ->
        rows.mapNotNull { runCatching { json.decodeFromString<ProductAnalysisReport>(it.reportJson) }.getOrNull() }
    }

    suspend fun lookupBarcode(rawBarcode: String): LookupOutcome {
        val validation = BarcodeUtils.validateAndNormalizeBarcode(rawBarcode)
        val barcode = if (validation.normalized.isNotEmpty()) validation.normalized else rawBarcode.trim()
        if (barcode.length !in 8..14 || !barcode.all { it.isDigit() }) {
            return LookupOutcome.Failed(validation.error ?: "Enter an 8 to 14 digit barcode.")
        }

        // Check fresh local cache (< 12h)
        val cached = db.offCacheDao().getByBarcode(barcode)
        val now = System.currentTimeMillis()
        val twelveHoursMs = 12 * 60 * 60 * 1000L
        if (cached != null && now - cached.cachedAtMs < twelveHoursMs) {
            val decoded = runCatching { json.decodeFromString<ProductAnalysisReport>(cached.reportJson) }.getOrNull()
            if (decoded != null) {
                recordHistory(decoded)
                return LookupOutcome.Ready(decoded, fromOfflineCache = false)
            }
        }

        return when (val result = offClient.fetchProduct(barcode)) {
            is OffProductResult.Success -> {
                val analysis = engine.evaluateProduct(result.product)
                val alternatives = fetchComparableAlternatives(result.product, analysis.overallScore)
                val report = ProductAnalysisReport(
                    product = result.product,
                    analysis = analysis,
                    laboratoryFindingsStatus = datasets.contaminantsDataset.productSpecificDefaultMessage,
                    alternatives = alternatives,
                )
                val encoded = json.encodeToString(report)
                db.offCacheDao().upsert(
                    CachedProductEntity(
                        barcode = report.product.barcode,
                        productName = report.product.productName,
                        brand = report.product.brand,
                        reportJson = encoded,
                        cachedAtMs = now,
                    ),
                )
                recordHistory(report)
                LookupOutcome.Ready(report, fromOfflineCache = false)
            }
            is OffProductResult.NotFound -> LookupOutcome.Failed(result.message)
            is OffProductResult.RateLimited -> {
                if (cached != null) {
                    val decoded = runCatching { json.decodeFromString<ProductAnalysisReport>(cached.reportJson) }.getOrNull()
                    if (decoded != null) return LookupOutcome.Ready(decoded, fromOfflineCache = true)
                }
                LookupOutcome.Failed("Open Food Facts rate limit reached. Try again in ${result.retryAfterSeconds}s.")
            }
            is OffProductResult.Error -> {
                if (cached != null) {
                    val decoded = runCatching { json.decodeFromString<ProductAnalysisReport>(cached.reportJson) }.getOrNull()
                    if (decoded != null) return LookupOutcome.Ready(decoded, fromOfflineCache = true)
                }
                LookupOutcome.Failed("Offline or upstream error (${result.message}). No cached copy found for $barcode.")
            }
        }
    }

    private suspend fun fetchComparableAlternatives(
        product: NormalizedProduct,
        baseScore: Int?,
    ): List<ProductAlternative> {
        val cat = product.primaryCategoryTag ?: return emptyList()
        val searchRes = offClient.searchByCategoryTag(cat, pageSize = 8)
        if (searchRes !is OffSearchResult.Success) return emptyList()

        return searchRes.products
            .filter { it.barcode != product.barcode && !it.productName.isNullOrBlank() }
            .mapNotNull { candidate ->
                val eval = engine.evaluateProduct(candidate)
                val score = eval.overallScore ?: return@mapNotNull null
                if (baseScore != null && score <= baseScore) return@mapNotNull null
                ProductAlternative(
                    barcode = candidate.barcode,
                    productName = candidate.productName ?: candidate.barcode,
                    brand = candidate.brand,
                    imageUrl = candidate.imageUrl,
                    overallScore = score,
                    bandLabel = eval.band?.label ?: "Evaluated",
                    novaGroup = eval.nova.group,
                    reason = buildString {
                        append("Higher FoodScope Score ($score/100)")
                        if (eval.nova.group != null) append(" · NOVA ${eval.nova.group}")
                    },
                )
            }
            .sortedByDescending { it.overallScore }
            .take(3)
    }

    suspend fun searchProducts(query: String): OffSearchResult = offClient.searchProducts(query)

    fun evaluateManualOcr(
        productName: String?,
        ingredientsText: String,
        nutriments: NutrimentValuesPer100g,
    ): ProductAnalysisReport {
        val product = NormalizedProduct(
            barcode = "manual-ocr",
            productName = productName?.trim()?.takeIf { it.isNotEmpty() } ?: "On-Device Label Scan",
            ingredientsText = ingredientsText.trim().takeIf { it.isNotEmpty() },
            parsedIngredients = engine.splitIngredientList(ingredientsText),
            nutriments = nutriments,
            source = ProductSourceMetadata(
                sourceName = "On-device ML Kit OCR / Manual Entry",
                sourceRecordUrl = "local://ocr-scan",
                fetchedAtIso = utcNowIso(),
                dataCompletenessState = if (nutriments.energyKj != null || nutriments.energyKcal != null) "partial" else "minimal",
            ),
        )
        val analysis = engine.evaluateProduct(product)
        return ProductAnalysisReport(
            product = product,
            analysis = analysis,
            laboratoryFindingsStatus = datasets.contaminantsDataset.productSpecificDefaultMessage,
        )
    }

    private suspend fun recordHistory(report: ProductAnalysisReport) {
        if (report.product.barcode == "manual-ocr") return
        db.historyDao().upsert(
            ScanHistoryEntity(
                barcode = report.product.barcode,
                productName = report.product.productName ?: "Unnamed Product (${report.product.barcode})",
                brand = report.product.brand,
                overallScore = report.analysis.overallScore,
                bandLabel = report.analysis.band?.label,
                reportJson = json.encodeToString(report),
                scannedAtMs = System.currentTimeMillis(),
            ),
        )
        db.historyDao().trimToFifty()
    }

    suspend fun isFavourite(barcode: String): Boolean = db.favouriteDao().isFavourite(barcode)

    suspend fun toggleFavourite(report: ProductAnalysisReport): Boolean {
        val exists = db.favouriteDao().isFavourite(report.product.barcode)
        if (exists) {
            db.favouriteDao().deleteByBarcode(report.product.barcode)
            return false
        }
        db.favouriteDao().upsert(
            FavouriteEntity(
                barcode = report.product.barcode,
                productName = report.product.productName ?: report.product.barcode,
                brand = report.product.brand,
                overallScore = report.analysis.overallScore,
                reportJson = json.encodeToString(report),
                savedAtMs = System.currentTimeMillis(),
            ),
        )
        return true
    }

    suspend fun exportBackupJson(): String {
        val profile = prefs.getProfile()
        val history = db.historyDao().getAllHistory()
            .mapNotNull { runCatching { json.decodeFromString<ProductAnalysisReport>(it.reportJson) }.getOrNull() }
        val favourites = db.favouriteDao().getAllFavourites()
            .mapNotNull { runCatching { json.decodeFromString<ProductAnalysisReport>(it.reportJson) }.getOrNull() }
        return json.encodeToString(
            BackupPayload(
                schemaVersion = "1.0.0",
                exportedAt = utcNowIso(),
                profile = profile,
                history = history,
                favourites = favourites,
            ),
        )
    }

    private fun utcNowIso(): String {
        val sdf = SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss'Z'", Locale.US)
        sdf.timeZone = TimeZone.getTimeZone("UTC")
        return sdf.format(Date())
    }

    suspend fun importBackupJson(rawJson: String): Result<String> {
        return runCatching {
            val payload = json.decodeFromString<BackupPayload>(rawJson)
            prefs.saveProfile(payload.profile)
            for (item in payload.history.take(50)) {
                recordHistory(item)
            }
            for (fav in payload.favourites) {
                db.favouriteDao().upsert(
                    FavouriteEntity(
                        barcode = fav.product.barcode,
                        productName = fav.product.productName ?: fav.product.barcode,
                        brand = fav.product.brand,
                        overallScore = fav.analysis.overallScore,
                        reportJson = json.encodeToString(fav),
                        savedAtMs = System.currentTimeMillis(),
                    ),
                )
            }
            "Restored profile, ${payload.history.size} history item(s), and ${payload.favourites.size} favourite(s)."
        }
    }

    suspend fun clearAllLocalData() {
        db.offCacheDao().clearAll()
        db.historyDao().clearAll()
        db.favouriteDao().clearAll()
        prefs.resetAll()
    }
}
