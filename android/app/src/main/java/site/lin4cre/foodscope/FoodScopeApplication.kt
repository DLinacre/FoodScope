package site.lin4cre.foodscope

import android.app.Application
import androidx.work.Constraints
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.NetworkType
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import site.lin4cre.foodscope.data.CacheRefreshWorker
import java.util.concurrent.TimeUnit

class FoodScopeApplication : Application() {
    override fun onCreate() {
        super.onCreate()
        scheduleCacheRefresh()
    }

    private fun scheduleCacheRefresh() {
        val constraints = Constraints.Builder()
            .setRequiredNetworkType(NetworkType.UNMETERED)
            .setRequiresBatteryNotLow(true)
            .build()

        val request = PeriodicWorkRequestBuilder<CacheRefreshWorker>(24, TimeUnit.HOURS)
            .setConstraints(constraints)
            .build()

        WorkManager.getInstance(this).enqueueUniquePeriodicWork(
            "foodscope_cache_refresh",
            ExistingPeriodicWorkPolicy.KEEP,
            request,
        )
    }
}
