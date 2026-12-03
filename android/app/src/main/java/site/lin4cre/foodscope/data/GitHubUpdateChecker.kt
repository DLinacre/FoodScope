package site.lin4cre.foodscope.data

import android.content.Context
import android.content.pm.PackageInfo
import android.content.pm.PackageManager
import android.os.Build
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json
import okhttp3.OkHttpClient
import okhttp3.Request
import site.lin4cre.foodscope.BuildConfig
import java.io.File
import java.io.FileOutputStream
import java.security.MessageDigest
import java.util.concurrent.TimeUnit

@Serializable
data class GitHubReleaseAssetDto(
    val name: String,
    val size: Long,
    val browser_download_url: String,
)

@Serializable
data class GitHubReleaseDto(
    val tag_name: String,
    val name: String? = null,
    val body: String? = null,
    val draft: Boolean = false,
    val prerelease: Boolean = false,
    val published_at: String? = null,
    val html_url: String,
    val assets: List<GitHubReleaseAssetDto> = emptyList(),
)

@Serializable
data class AvailableUpdateInfo(
    val versionName: String,
    val tagName: String,
    val releaseTitle: String,
    val releaseNotes: String,
    val htmlUrl: String,
    val apkName: String,
    val apkUrl: String,
    val apkSizeBytes: Long,
    val expectedSha256: String,
    val publishedAt: String? = null,
)

sealed class UpdateCheckResult {
    data class UpdateAvailable(val update: AvailableUpdateInfo) : UpdateCheckResult()
    data class UpToDate(val currentVersion: String) : UpdateCheckResult()
    data class Error(val message: String) : UpdateCheckResult()
}

sealed class UpdateDownloadResult {
    data class Verified(val apkFile: File, val sha256: String, val versionCode: Long) : UpdateDownloadResult()
    data class Failed(val message: String) : UpdateDownloadResult()
}

object UpdatePolicy {
    private val PRODUCTION_APK_REGEX = Regex("^(FoodScope-v[0-9.]+-release|app-release)\\.apk$")
    private val SEMVER_REGEX = Regex("^v?(\\d+)\\.(\\d+)\\.(\\d+)$")
    private val SHA256_LINE_REGEX = Regex("^([a-fA-F0-9]{64})\\s+\\*?(.+)$")

    fun compareSemver(candidateTag: String, currentVersion: String): Int {
        val cMatch = SEMVER_REGEX.matchEntire(candidateTag.trim()) ?: return -1
        val curMatch = SEMVER_REGEX.matchEntire(currentVersion.trim()) ?: return 0
        for (i in 1..3) {
            val cPart = cMatch.groupValues[i].toIntOrNull() ?: 0
            val curPart = curMatch.groupValues[i].toIntOrNull() ?: 0
            if (cPart != curPart) return cPart.compareTo(curPart)
        }
        return 0
    }

    fun isTrustedDownloadUrl(url: String): Boolean {
        return url.startsWith("https://github.com/DLinacre/FoodScope/") ||
            url.startsWith("https://objects.githubusercontent.com/")
    }

    fun parseSha256Sums(raw: String): Map<String, String> {
        val map = LinkedHashMap<String, String>()
        for (line in raw.lineSequence()) {
            val trimmed = line.trim()
            val m = SHA256_LINE_REGEX.matchEntire(trimmed) ?: continue
            val hash = m.groupValues[1].lowercase()
            val filename = m.groupValues[2].trim().substringAfterLast('/')
            map[filename] = hash
        }
        return map
    }

    fun selectEligibleUpdate(
        releases: List<GitHubReleaseDto>,
        currentVersionName: String,
        checksumsByReleaseTag: Map<String, Map<String, String>>,
    ): AvailableUpdateInfo? {
        for (release in releases) {
            if (release.draft || release.prerelease) continue
            if (compareSemver(release.tag_name, currentVersionName) <= 0) continue

            val apkAsset = release.assets.firstOrNull { asset ->
                PRODUCTION_APK_REGEX.matches(asset.name) &&
                    !asset.name.contains("debug", ignoreCase = true) &&
                    !asset.name.contains("unsigned", ignoreCase = true) &&
                    isTrustedDownloadUrl(asset.browser_download_url)
            } ?: continue

            val checksums = checksumsByReleaseTag[release.tag_name] ?: continue
            val expectedSha = checksums[apkAsset.name] ?: continue
            val versionClean = release.tag_name.trim().removePrefix("v")

            return AvailableUpdateInfo(
                versionName = versionClean,
                tagName = release.tag_name,
                releaseTitle = release.name ?: release.tag_name,
                releaseNotes = release.body?.trim().orEmpty().ifEmpty { "See GitHub release for full notes." },
                htmlUrl = release.html_url,
                apkName = apkAsset.name,
                apkUrl = apkAsset.browser_download_url,
                apkSizeBytes = apkAsset.size,
                expectedSha256 = expectedSha,
                publishedAt = release.published_at,
            )
        }
        return null
    }
}

class GitHubUpdateChecker(private val context: Context) {
    private val json = Json { ignoreUnknownKeys = true }
    private val client = OkHttpClient.Builder()
        .connectTimeout(12, TimeUnit.SECONDS)
        .readTimeout(30, TimeUnit.SECONDS)
        .build()

    companion object {
        const val RELEASES_API_URL = "https://api.github.com/repos/DLinacre/FoodScope/releases?per_page=10"
        const val PRODUCTION_PACKAGE_ID = "site.lin4cre.foodscope"
    }

    suspend fun checkForUpdates(): UpdateCheckResult = withContext(Dispatchers.IO) {
        try {
            val req = Request.Builder()
                .url(RELEASES_API_URL)
                .header("Accept", "application/vnd.github+json")
                .header("User-Agent", "FoodScope-Android/${BuildConfig.VERSION_NAME}")
                .build()

            val releases: List<GitHubReleaseDto> = client.newCall(req).execute().use { res ->
                if (!res.isSuccessful) {
                    return@withContext UpdateCheckResult.Error("GitHub Releases returned HTTP ${res.code}.")
                }
                val body = res.body?.string() ?: return@withContext UpdateCheckResult.Error("Empty GitHub Releases response.")
                json.decodeFromString(body)
            }

            val checksumsMap = LinkedHashMap<String, Map<String, String>>()
            for (release in releases) {
                if (release.draft || release.prerelease) continue
                if (UpdatePolicy.compareSemver(release.tag_name, BuildConfig.VERSION_NAME) <= 0) continue

                val sumsAsset = release.assets.firstOrNull {
                    it.name == "SHA256SUMS.txt" && UpdatePolicy.isTrustedDownloadUrl(it.browser_download_url)
                } ?: continue

                val sumsReq = Request.Builder()
                    .url(sumsAsset.browser_download_url)
                    .header("User-Agent", "FoodScope-Android/${BuildConfig.VERSION_NAME}")
                    .build()

                val sumsText = client.newCall(sumsReq).execute().use { sumsRes ->
                    if (sumsRes.isSuccessful) sumsRes.body?.string() else null
                } ?: continue

                checksumsMap[release.tag_name] = UpdatePolicy.parseSha256Sums(sumsText)
            }

            val eligible = UpdatePolicy.selectEligibleUpdate(
                releases = releases,
                currentVersionName = BuildConfig.VERSION_NAME,
                checksumsByReleaseTag = checksumsMap,
            )

            if (eligible != null) {
                UpdateCheckResult.UpdateAvailable(eligible)
            } else {
                UpdateCheckResult.UpToDate(BuildConfig.VERSION_NAME)
            }
        } catch (e: Exception) {
            UpdateCheckResult.Error(e.message ?: "Update check failed.")
        }
    }

    suspend fun downloadAndVerifyUpdate(
        update: AvailableUpdateInfo,
        onProgress: (Float) -> Unit,
    ): UpdateDownloadResult = withContext(Dispatchers.IO) {
        if (!UpdatePolicy.isTrustedDownloadUrl(update.apkUrl)) {
            return@withContext UpdateDownloadResult.Failed("Untrusted update download URL rejected.")
        }

        val updatesDir = File(context.cacheDir, "updates").apply { mkdirs() }
        val targetFile = File(updatesDir, update.apkName)
        if (targetFile.exists()) targetFile.delete()

        try {
            val req = Request.Builder()
                .url(update.apkUrl)
                .header("User-Agent", "FoodScope-Android/${BuildConfig.VERSION_NAME}")
                .build()

            client.newCall(req).execute().use { res ->
                if (!res.isSuccessful) {
                    return@withContext UpdateDownloadResult.Failed("APK download failed with HTTP ${res.code}.")
                }
                val body = res.body ?: return@withContext UpdateDownloadResult.Failed("Empty APK download stream.")
                val totalBytes = body.contentLength().takeIf { it > 0L } ?: update.apkSizeBytes
                val digest = MessageDigest.getInstance("SHA-256")
                var downloaded = 0L

                body.byteStream().use { input ->
                    FileOutputStream(targetFile).use { output ->
                        val buffer = ByteArray(16 * 1024)
                        while (true) {
                            val read = input.read(buffer)
                            if (read <= 0) break
                            output.write(buffer, 0, read)
                            digest.update(buffer, 0, read)
                            downloaded += read
                            if (totalBytes > 0L) {
                                onProgress((downloaded.toFloat() / totalBytes.toFloat()).coerceIn(0f, 1f))
                            }
                        }
                    }
                }

                val actualSha = digest.digest().joinToString("") { "%02x".format(it) }
                if (!actualSha.equals(update.expectedSha256, ignoreCase = true)) {
                    targetFile.delete()
                    return@withContext UpdateDownloadResult.Failed(
                        "SHA-256 checksum mismatch! Expected ${update.expectedSha256}, got $actualSha.",
                    )
                }

                val verification = verifyDownloadedApk(targetFile)
                if (verification != null) {
                    return@withContext verification
                }
                val versionCode = readArchiveVersionCode(targetFile)
                UpdateDownloadResult.Verified(targetFile, actualSha, versionCode)
            }
        } catch (e: Exception) {
            targetFile.delete()
            UpdateDownloadResult.Failed(e.message ?: "Update download failed.")
        }
    }

    @Suppress("DEPRECATION")
    private fun verifyDownloadedApk(apkFile: File): UpdateDownloadResult.Failed? {
        val pm = context.packageManager
        val flags = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            PackageManager.GET_SIGNING_CERTIFICATES
        } else {
            PackageManager.GET_SIGNATURES
        }

        val archiveInfo: PackageInfo = pm.getPackageArchiveInfo(apkFile.absolutePath, flags)
            ?: run {
                apkFile.delete()
                return UpdateDownloadResult.Failed("Downloaded file is not a valid Android APK.")
            }

        if (archiveInfo.packageName != PRODUCTION_PACKAGE_ID) {
            apkFile.delete()
            return UpdateDownloadResult.Failed(
                "Package ID mismatch: expected $PRODUCTION_PACKAGE_ID, got ${archiveInfo.packageName}.",
            )
        }

        val archiveVersionCode = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            archiveInfo.longVersionCode
        } else {
            archiveInfo.versionCode.toLong()
        }

        if (archiveVersionCode <= BuildConfig.VERSION_CODE.toLong()) {
            apkFile.delete()
            return UpdateDownloadResult.Failed(
                "APK versionCode ($archiveVersionCode) is not newer than installed (${BuildConfig.VERSION_CODE}).",
            )
        }

        val archiveCerts = extractCertFingerprints(archiveInfo)
        if (archiveCerts.isEmpty()) {
            apkFile.delete()
            return UpdateDownloadResult.Failed("APK contains no valid signing certificate (unsigned APKs are rejected).")
        }

        // When upgrading an existing production installation, enforce matching signing certificate
        if (BuildConfig.APPLICATION_ID == PRODUCTION_PACKAGE_ID) {
            val installedInfo = runCatching {
                pm.getPackageInfo(PRODUCTION_PACKAGE_ID, flags)
            }.getOrNull()
            if (installedInfo != null) {
                val installedCerts = extractCertFingerprints(installedInfo)
                if (installedCerts.isNotEmpty() && archiveCerts.intersect(installedCerts).isEmpty()) {
                    apkFile.delete()
                    return UpdateDownloadResult.Failed(
                        "Signing certificate mismatch against installed production FoodScope app.",
                    )
                }
            }
        }

        return null
    }

    @Suppress("DEPRECATION")
    private fun readArchiveVersionCode(apkFile: File): Long {
        val info = context.packageManager.getPackageArchiveInfo(apkFile.absolutePath, 0) ?: return 0L
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            info.longVersionCode
        } else {
            info.versionCode.toLong()
        }
    }

    @Suppress("DEPRECATION")
    private fun extractCertFingerprints(info: PackageInfo): Set<String> {
        val sigs = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            info.signingInfo?.apkContentsSigners ?: emptyArray()
        } else {
            info.signatures ?: emptyArray()
        }
        val md = MessageDigest.getInstance("SHA-256")
        return sigs.map { sig ->
            md.digest(sig.toByteArray()).joinToString("") { "%02x".format(it) }
        }.toSet()
    }
}
