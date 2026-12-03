package site.lin4cre.foodscope.data

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.contentOrNull
import kotlinx.serialization.json.doubleOrNull
import kotlinx.serialization.json.intOrNull
import kotlinx.serialization.json.jsonObject
import okhttp3.HttpUrl.Companion.toHttpUrl
import okhttp3.OkHttpClient
import okhttp3.Request
import site.lin4cre.foodscope.core.NormalizedProduct
import site.lin4cre.foodscope.core.NutrimentValuesPer100g
import site.lin4cre.foodscope.core.ProductSourceMetadata
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.TimeZone
import java.util.concurrent.TimeUnit

sealed class OffProductResult {
    data class Success(val product: NormalizedProduct) : OffProductResult()
    data class NotFound(val message: String) : OffProductResult()
    data class RateLimited(val retryAfterSeconds: Int) : OffProductResult()
    data class Error(val message: String) : OffProductResult()
}

sealed class OffSearchResult {
    data class Success(val products: List<NormalizedProduct>) : OffSearchResult()
    data class RateLimited(val retryAfterSeconds: Int) : OffSearchResult()
    data class Error(val message: String) : OffSearchResult()
}

private class SlidingWindowLimiter(
    private val maxRequests: Int,
    private val windowMs: Long,
) {
    private val timestamps = ArrayDeque<Long>()

    @Synchronized
    fun tryAcquire(now: Long = System.currentTimeMillis()): Pair<Boolean, Int> {
        while (timestamps.isNotEmpty() && now - timestamps.first() >= windowMs) {
            timestamps.removeFirst()
        }
        if (timestamps.size >= maxRequests) {
            val waitMs = maxOf(1000L, windowMs - (now - timestamps.first()))
            return false to ((waitMs + 999L) / 1000L).toInt()
        }
        timestamps.addLast(now)
        return true to 0
    }
}

class OpenFoodFactsClient {
    private val client = OkHttpClient.Builder()
        .connectTimeout(10, TimeUnit.SECONDS)
        .readTimeout(15, TimeUnit.SECONDS)
        .build()

    private val json = Json { ignoreUnknownKeys = true; isLenient = true }
    private val productReadLimiter = SlidingWindowLimiter(15, 60_000L)
    private val searchLimiter = SlidingWindowLimiter(10, 60_000L)

    companion object {
        const val USER_AGENT = "FoodScope-Android/0.1.0 (https://github.com/DLinacre/FoodScope)"
        private const val PRODUCT_FIELDS =
            "code,product_name,product_name_en,brands,quantity,categories_tags,ingredients_text,ingredients_text_en,additives_tags,allergens_tags,traces_tags,labels_tags,nova_group,nutriscore_grade,image_front_url,nutriments"
        private val BEVERAGE_HINTS = setOf(
            "en:beverages",
            "en:sodas",
            "en:juices-and-nectars",
            "en:waters",
            "en:teas",
            "en:coffees",
            "en:plant-based-beverages",
            "en:energy-drinks",
            "en:soft-drinks",
        )
    }

    suspend fun fetchProduct(barcode: String): OffProductResult = withContext(Dispatchers.IO) {
        val (allowed, retryAfter) = productReadLimiter.tryAcquire()
        if (!allowed) {
            return@withContext OffProductResult.RateLimited(retryAfter)
        }

        val url = "https://world.openfoodfacts.org/api/v3/product/$barcode".toHttpUrl().newBuilder()
            .addQueryParameter("product_type", "all")
            .addQueryParameter("fields", PRODUCT_FIELDS)
            .build()

        val request = Request.Builder()
            .url(url)
            .header("User-Agent", USER_AGENT)
            .header("Accept", "application/json")
            .build()

        return@withContext try {
            client.newCall(request).execute().use { response ->
                if (response.code == 404) {
                    return@use OffProductResult.NotFound("Product $barcode was not found in Open Food Facts.")
                }
                if (response.code == 429) {
                    return@use OffProductResult.RateLimited(60)
                }
                if (!response.isSuccessful) {
                    return@use OffProductResult.Error("Open Food Facts returned HTTP ${response.code}.")
                }
                val body = response.body?.string() ?: return@use OffProductResult.Error("Empty response body.")
                val root = json.parseToJsonElement(body).jsonObject
                val status = (root["status"] as? JsonPrimitive)?.contentOrNull
                val productObj = root["product"] as? JsonObject
                if (status == "failure" || productObj == null) {
                    return@use OffProductResult.NotFound("Product $barcode was not found in Open Food Facts.")
                }
                OffProductResult.Success(mapOffProduct(productObj, barcode))
            }
        } catch (e: Exception) {
            OffProductResult.Error(e.message ?: "Network request failed.")
        }
    }

    suspend fun searchProducts(query: String, ukFirst: Boolean = true, pageSize: Int = 12): OffSearchResult =
        withContext(Dispatchers.IO) {
            val (allowed, retryAfter) = searchLimiter.tryAcquire()
            if (!allowed) {
                return@withContext OffSearchResult.RateLimited(retryAfter)
            }

            val finalQuery = if (ukFirst && !query.contains("countries_tags")) {
                "$query countries_tags:\"en:united-kingdom\""
            } else {
                query
            }

            val url = "https://search.openfoodfacts.org/search".toHttpUrl().newBuilder()
                .addQueryParameter("q", finalQuery)
                .addQueryParameter("page_size", pageSize.coerceIn(1, 24).toString())
                .addQueryParameter("fields", PRODUCT_FIELDS)
                .build()

            val request = Request.Builder()
                .url(url)
                .header("User-Agent", USER_AGENT)
                .header("Accept", "application/json")
                .build()

            return@withContext try {
                client.newCall(request).execute().use { response ->
                    if (response.code == 429) {
                        return@use OffSearchResult.RateLimited(60)
                    }
                    if (!response.isSuccessful) {
                        return@use OffSearchResult.Error("Search service returned HTTP ${response.code}.")
                    }
                    val body = response.body?.string() ?: return@use OffSearchResult.Error("Empty search response.")
                    val root = json.parseToJsonElement(body).jsonObject
                    val hits = (root["hits"] as? JsonArray).orEmpty()
                    val mapped = hits.mapNotNull { el ->
                        val obj = el as? JsonObject ?: return@mapNotNull null
                        val code = obj.str("code") ?: return@mapNotNull null
                        mapOffProduct(obj, code)
                    }
                    OffSearchResult.Success(mapped)
                }
            } catch (e: Exception) {
                OffSearchResult.Error(e.message ?: "Search request failed.")
            }
        }

    suspend fun searchByCategoryTag(categoryTag: String, pageSize: Int = 8): OffSearchResult =
        withContext(Dispatchers.IO) {
            val (allowed, retryAfter) = searchLimiter.tryAcquire()
            if (!allowed) {
                return@withContext OffSearchResult.RateLimited(retryAfter)
            }

            val url = "https://search.openfoodfacts.org/search".toHttpUrl().newBuilder()
                .addQueryParameter("q", "categories_tags:\"$categoryTag\"")
                .addQueryParameter("page_size", pageSize.coerceIn(1, 16).toString())
                .addQueryParameter("fields", PRODUCT_FIELDS)
                .build()

            val request = Request.Builder()
                .url(url)
                .header("User-Agent", USER_AGENT)
                .header("Accept", "application/json")
                .build()

            return@withContext try {
                client.newCall(request).execute().use { response ->
                    if (response.code == 429) return@use OffSearchResult.RateLimited(60)
                    if (!response.isSuccessful) return@use OffSearchResult.Error("HTTP ${response.code}")
                    val body = response.body?.string() ?: return@use OffSearchResult.Error("Empty body")
                    val root = json.parseToJsonElement(body).jsonObject
                    val hits = (root["hits"] as? JsonArray).orEmpty()
                    val mapped = hits.mapNotNull { el ->
                        val obj = el as? JsonObject ?: return@mapNotNull null
                        val code = obj.str("code") ?: return@mapNotNull null
                        mapOffProduct(obj, code)
                    }
                    OffSearchResult.Success(mapped)
                }
            } catch (e: Exception) {
                OffSearchResult.Error(e.message ?: "Category search failed.")
            }
        }

    private fun JsonObject.str(key: String): String? =
        (this[key] as? JsonPrimitive)?.contentOrNull?.trim()?.takeIf { it.isNotEmpty() }

    private fun JsonObject.strList(key: String): List<String> =
        (this[key] as? JsonArray)?.mapNotNull { (it as? JsonPrimitive)?.contentOrNull?.trim()?.takeIf { s -> s.isNotEmpty() } }
            ?: emptyList()

    private fun JsonObject.num(vararg keys: String): Double? {
        for (k in keys) {
            val p = this[k] as? JsonPrimitive ?: continue
            val d = p.doubleOrNull ?: p.contentOrNull?.toDoubleOrNull()
            if (d != null && d.isFinite()) return d
        }
        return null
    }

    private fun mapOffProduct(raw: JsonObject, fallbackBarcode: String): NormalizedProduct {
        val code = raw.str("code") ?: fallbackBarcode
        val productName = raw.str("product_name_en") ?: raw.str("product_name")
        val brand = raw.str("brands")
        val quantity = raw.str("quantity")
        val imageUrl = raw.str("image_front_url")
        val categoriesTags = raw.strList("categories_tags")
        val additivesTags = raw.strList("additives_tags")
        val allergensTags = raw.strList("allergens_tags")
        val tracesTags = raw.strList("traces_tags")
        val labelsTags = raw.strList("labels_tags")
        val ingredientsText = raw.str("ingredients_text_en") ?: raw.str("ingredients_text")
        val novaGroup = (raw["nova_group"] as? JsonPrimitive)?.intOrNull?.takeIf { it in 1..4 }
        val nutriscore = raw.str("nutriscore_grade")

        val nutrObj = raw["nutriments"] as? JsonObject ?: JsonObject(emptyMap())
        val saltG = nutrObj.num("salt_100g", "salt")
        val sodiumG = nutrObj.num("sodium_100g", "sodium") ?: saltG?.let { it / 2.5 }
        val nutriments = NutrimentValuesPer100g(
            energyKj = nutrObj.num("energy-kj_100g", "energy_100g"),
            energyKcal = nutrObj.num("energy-kcal_100g"),
            fatG = nutrObj.num("fat_100g"),
            saturatedFatG = nutrObj.num("saturated-fat_100g"),
            carbohydratesG = nutrObj.num("carbohydrates_100g"),
            sugarsG = nutrObj.num("sugars_100g"),
            fiberG = nutrObj.num("fiber_100g"),
            proteinsG = nutrObj.num("proteins_100g"),
            saltG = saltG ?: sodiumG?.let { it * 2.5 },
            sodiumG = sodiumG,
            fruitsVegetablesNutsPercent = nutrObj.num(
                "fruits-vegetables-nuts-estimate-from-ingredients_100g",
                "fruits-vegetables-nuts_100g",
                "fruits-vegetables-legumes-estimate-from-ingredients_100g",
            ),
        )

        val missingFields = mutableListOf<String>()
        if (productName == null) missingFields.add("product name")
        if (ingredientsText == null) missingFields.add("ingredients text")
        if (nutriments.energyKj == null && nutriments.energyKcal == null) missingFields.add("energy")
        if (nutriments.saturatedFatG == null) missingFields.add("saturated fat")
        if (nutriments.sugarsG == null) missingFields.add("sugars")
        if (nutriments.saltG == null && nutriments.sodiumG == null) missingFields.add("salt")
        if (nutriments.proteinsG == null) missingFields.add("protein")

        val completeness = when {
            missingFields.isEmpty() -> "complete"
            missingFields.size <= 3 -> "partial"
            else -> "minimal"
        }

        val isBeverage = categoriesTags.any { BEVERAGE_HINTS.contains(it) }
        val primaryCategory = categoriesTags.lastOrNull()

        return NormalizedProduct(
            barcode = code,
            productName = productName,
            brand = brand,
            quantity = quantity,
            imageUrl = imageUrl,
            categoriesTags = categoriesTags,
            primaryCategoryTag = primaryCategory,
            isBeverage = isBeverage,
            ingredientsText = ingredientsText,
            additivesTags = additivesTags,
            allergensTags = allergensTags,
            tracesTags = tracesTags,
            labelsTags = labelsTags,
            novaGroupFromSource = novaGroup,
            nutriscoreGradeFromSource = nutriscore,
            nutriments = nutriments,
            source = ProductSourceMetadata(
                sourceName = "Open Food Facts (ODbL)",
                sourceRecordUrl = "https://world.openfoodfacts.org/product/$code",
                fetchedAtIso = utcNowIso(),
                dataCompletenessState = completeness,
                missingFields = missingFields,
            ),
        )
    }

    private fun utcNowIso(): String {
        val sdf = SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss'Z'", Locale.US)
        sdf.timeZone = TimeZone.getTimeZone("UTC")
        return sdf.format(Date())
    }
}
