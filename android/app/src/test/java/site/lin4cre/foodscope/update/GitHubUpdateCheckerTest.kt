package site.lin4cre.foodscope.update

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import site.lin4cre.foodscope.data.GitHubReleaseAssetDto
import site.lin4cre.foodscope.data.GitHubReleaseDto
import site.lin4cre.foodscope.data.UpdatePolicy

class GitHubUpdateCheckerTest {
    @Test
    fun comparesSemanticVersionsAccurately() {
        assertTrue(UpdatePolicy.compareSemver("v0.2.0", "0.1.0") > 0)
        assertTrue(UpdatePolicy.compareSemver("v0.2.1", "0.2.0") > 0)
        assertTrue(UpdatePolicy.compareSemver("v1.0.0", "0.9.9") > 0)
        assertEquals(0, UpdatePolicy.compareSemver("v0.2.0", "0.2.0"))
        assertTrue(UpdatePolicy.compareSemver("v0.1.0", "0.2.0") < 0)
    }

    @Test
    fun parsesSha256SumsAndRejectsDebugUnsignedDraftAndPrerelease() {
        val sums = UpdatePolicy.parseSha256Sums(
            """
            1111111111111111111111111111111111111111111111111111111111111111  app-debug.apk
            2222222222222222222222222222222222222222222222222222222222222222  app-release-unsigned.apk
            aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa  FoodScope-v0.3.0-release.apk
            """.trimIndent(),
        )
        assertEquals(3, sums.size)
        assertEquals(
            "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
            sums["FoodScope-v0.3.0-release.apk"],
        )

        val draftRelease = GitHubReleaseDto(
            tag_name = "v0.3.0",
            draft = true,
            prerelease = false,
            html_url = "https://github.com/DLinacre/FoodScope/releases/tag/v0.3.0",
            assets = listOf(
                GitHubReleaseAssetDto(
                    name = "FoodScope-v0.3.0-release.apk",
                    size = 123456L,
                    browser_download_url = "https://github.com/DLinacre/FoodScope/releases/download/v0.3.0/FoodScope-v0.3.0-release.apk",
                ),
            ),
        )
        val debugOnlyRelease = GitHubReleaseDto(
            tag_name = "v0.3.0",
            draft = false,
            prerelease = false,
            html_url = "https://github.com/DLinacre/FoodScope/releases/tag/v0.3.0",
            assets = listOf(
                GitHubReleaseAssetDto(
                    name = "app-debug.apk",
                    size = 123456L,
                    browser_download_url = "https://github.com/DLinacre/FoodScope/releases/download/v0.3.0/app-debug.apk",
                ),
                GitHubReleaseAssetDto(
                    name = "app-release-unsigned.apk",
                    size = 123456L,
                    browser_download_url = "https://github.com/DLinacre/FoodScope/releases/download/v0.3.0/app-release-unsigned.apk",
                ),
            ),
        )

        assertNull(
            UpdatePolicy.selectEligibleUpdate(
                listOf(draftRelease, debugOnlyRelease),
                "0.2.0",
                mapOf("v0.3.0" to sums),
            ),
        )

        val validRelease = draftRelease.copy(draft = false)
        val selected = UpdatePolicy.selectEligibleUpdate(
            listOf(validRelease),
            "0.2.0",
            mapOf("v0.3.0" to sums),
        )
        assertNotNull(selected)
        assertEquals("0.3.0", selected?.versionName)
        assertEquals("FoodScope-v0.3.0-release.apk", selected?.apkName)
    }
}
