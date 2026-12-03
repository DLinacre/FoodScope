package site.lin4cre.foodscope

import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.test.ext.junit.runners.AndroidJUnit4
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith

@RunWith(AndroidJUnit4::class)
class FoodScopeComposeUiTest {
    @get:Rule
    val composeRule = createAndroidComposeRule<MainActivity>()

    @Test
    fun bottomNavigationAndProfileUpdateSectionRender() {
        composeRule.onNodeWithText("Scan").assertIsDisplayed()
        composeRule.onNodeWithText("Saved").assertIsDisplayed()
        composeRule.onNodeWithText("Reference").assertIsDisplayed()
        composeRule.onNodeWithText("Profile").assertIsDisplayed()

        composeRule.onNodeWithText("Reference").performClick()
        composeRule.onNodeWithText("Evidence Reference").assertIsDisplayed()
        composeRule.onNodeWithText("Additives").assertIsDisplayed()

        composeRule.onNodeWithText("Profile").performClick()
        composeRule.onNodeWithText("Local Profile & Privacy").assertIsDisplayed()
        composeRule.onNodeWithText("App Version & GitHub Releases Updater")
            .performScrollTo()
            .assertIsDisplayed()
        composeRule.onNodeWithText("Check for Updates")
            .performScrollTo()
            .assertIsDisplayed()
    }
}
