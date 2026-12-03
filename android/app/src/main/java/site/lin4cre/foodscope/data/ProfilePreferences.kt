package site.lin4cre.foodscope.data

import android.content.Context
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.longPreferencesKey
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.map
import kotlinx.serialization.encodeToString
import kotlinx.serialization.json.Json
import site.lin4cre.foodscope.core.PersonalFoodProfile

private val Context.dataStore by preferencesDataStore(name = "foodscope_preferences")

class ProfilePreferences(private val context: Context) {
    private val json = Json { ignoreUnknownKeys = true; encodeDefaults = true }
    private val profileKey = stringPreferencesKey("personal_food_profile_json")
    private val lightThemeKey = booleanPreferencesKey("light_theme_enabled")
    private val lastUpdateCheckMsKey = longPreferencesKey("last_update_check_ms")
    private val cachedUpdateJsonKey = stringPreferencesKey("cached_update_release_json")

    val profileFlow: Flow<PersonalFoodProfile> = context.dataStore.data.map { prefs ->
        val raw = prefs[profileKey]
        if (raw.isNullOrBlank()) {
            PersonalFoodProfile()
        } else {
            runCatching { json.decodeFromString<PersonalFoodProfile>(raw) }
                .getOrDefault(PersonalFoodProfile())
        }
    }

    val lightThemeFlow: Flow<Boolean> = context.dataStore.data.map { prefs ->
        prefs[lightThemeKey] ?: false
    }

    val lastUpdateCheckMsFlow: Flow<Long> = context.dataStore.data.map { prefs ->
        prefs[lastUpdateCheckMsKey] ?: 0L
    }

    suspend fun getProfile(): PersonalFoodProfile = profileFlow.first()

    suspend fun saveProfile(profile: PersonalFoodProfile) {
        context.dataStore.edit { prefs ->
            prefs[profileKey] = json.encodeToString(profile)
        }
    }

    suspend fun setLightTheme(enabled: Boolean) {
        context.dataStore.edit { prefs ->
            prefs[lightThemeKey] = enabled
        }
    }

    suspend fun getLastUpdateCheckMs(): Long = lastUpdateCheckMsFlow.first()

    suspend fun setLastUpdateCheckMs(ts: Long) {
        context.dataStore.edit { prefs ->
            prefs[lastUpdateCheckMsKey] = ts
        }
    }

    suspend fun saveCachedUpdateJson(raw: String?) {
        context.dataStore.edit { prefs ->
            if (raw == null) prefs.remove(cachedUpdateJsonKey)
            else prefs[cachedUpdateJsonKey] = raw
        }
    }

    suspend fun getCachedUpdateJson(): String? = context.dataStore.data.first()[cachedUpdateJsonKey]

    suspend fun resetAll() {
        context.dataStore.edit { it.clear() }
    }
}
