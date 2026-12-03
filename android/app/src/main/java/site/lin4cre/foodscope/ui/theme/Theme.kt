package site.lin4cre.foodscope.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

val EmeraldAccent = Color(0xFF34D399)
val EmeraldDark = Color(0xFF059669)
val AmberNotice = Color(0xFFF59E0B)
val RoseAlert = Color(0xFFFB7185)
val SkyInfo = Color(0xFF38BDF8)

private val DarkColors = darkColorScheme(
    primary = EmeraldAccent,
    onPrimary = Color(0xFF042F1E),
    secondary = SkyInfo,
    background = Color(0xFF090E0C),
    onBackground = Color(0xFFF1F5F3),
    surface = Color(0xFF101815),
    onSurface = Color(0xFFF1F5F3),
    surfaceVariant = Color(0xFF18241F),
    onSurfaceVariant = Color(0xFF9FB0A8),
    outline = Color(0xFF23322C),
    error = RoseAlert,
)

private val LightColors = lightColorScheme(
    primary = EmeraldDark,
    onPrimary = Color.White,
    secondary = Color(0xFF0284C7),
    background = Color(0xFFF8FAF9),
    onBackground = Color(0xFF0F1A15),
    surface = Color(0xFFFFFFFF),
    onSurface = Color(0xFF0F1A15),
    surfaceVariant = Color(0xFFEAF2EE),
    onSurfaceVariant = Color(0xFF47574F),
    outline = Color(0xFFD6E2DC),
    error = Color(0xFFE11D48),
)

@Composable
fun FoodScopeTheme(
    lightTheme: Boolean = false,
    content: @Composable () -> Unit,
) {
    MaterialTheme(
        colorScheme = if (lightTheme) LightColors else DarkColors,
        content = content,
    )
}
