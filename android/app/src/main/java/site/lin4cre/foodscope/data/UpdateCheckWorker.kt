package site.lin4cre.foodscope.data

import android.content.Context
import androidx.work.CoroutineWorker
import androidx.work.WorkerParameters
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json

class UpdateCheckWorker(
    appContext: Context,
    params: WorkerParameters,
) : CoroutineWorker(appContext, params) {

    private val json = Json { ignoreUnknownKeys = true }

    override suspend fun doWork(): Result {
        val prefs = ProfilePreferences(applicationContext)
        val checker = GitHubUpdateChecker(applicationContext)
        prefs.setLastUpdateCheckMs(System.currentTimeMillis())

        return when (val result = checker.checkForUpdates()) {
            is UpdateCheckResult.UpdateAvailable -> {
                prefs.saveCachedUpdateJson(json.encodeToString(result.update))
                Result.success()
            }
            is UpdateCheckResult.UpToDate -> {
                prefs.saveCachedUpdateJson(null)
                Result.success()
            }
            is UpdateCheckResult.Error -> Result.retry()
        }
    }
}
