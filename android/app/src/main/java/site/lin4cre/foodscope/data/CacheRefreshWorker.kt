package site.lin4cre.foodscope.data

import android.content.Context
import androidx.work.CoroutineWorker
import androidx.work.WorkerParameters
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json
import site.lin4cre.foodscope.core.CoreDatasets
import site.lin4cre.foodscope.core.FoodScopeEngine
import site.lin4cre.foodscope.core.ProductAnalysisReport

class CacheRefreshWorker(
    appContext: Context,
    params: WorkerParameters,
) : CoroutineWorker(appContext, params) {

    private val json = Json { ignoreUnknownKeys = true; encodeDefaults = true }

    override suspend fun doWork(): Result {
        val db = FoodScopeDatabase.getInstance(applicationContext)
        val oldest = db.offCacheDao().getOldestCached(limit = 5)
        if (oldest.isEmpty()) return Result.success()

        val datasets = CoreDatasets.fromStreams(
            scoringStream = applicationContext.assets.open("core/scoring-v1.json"),
            additivesStream = applicationContext.assets.open("core/additives-gb-efsa.json"),
            ingredientsStream = applicationContext.assets.open("core/ingredients-intelligence.json"),
            contaminantsStream = applicationContext.assets.open("core/contaminants-research.json"),
            sourcesStream = applicationContext.assets.open("core/sources-manifest.json"),
        )
        val engine = FoodScopeEngine(datasets)
        val client = OpenFoodFactsClient()

        for (entry in oldest) {
            when (val res = client.fetchProduct(entry.barcode)) {
                is OffProductResult.Success -> {
                    val analysis = engine.evaluateProduct(res.product)
                    val report = ProductAnalysisReport(
                        product = res.product,
                        analysis = analysis,
                        laboratoryFindingsStatus = datasets.contaminantsDataset.productSpecificDefaultMessage,
                    )
                    db.offCacheDao().upsert(
                        CachedProductEntity(
                            barcode = res.product.barcode,
                            productName = res.product.productName,
                            brand = res.product.brand,
                            reportJson = json.encodeToString(report),
                            cachedAtMs = System.currentTimeMillis(),
                        ),
                    )
                }
                is OffProductResult.RateLimited -> return Result.retry()
                else -> Unit
            }
        }
        return Result.success()
    }
}
