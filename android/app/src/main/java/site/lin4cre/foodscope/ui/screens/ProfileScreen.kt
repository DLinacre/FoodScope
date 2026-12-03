package site.lin4cre.foodscope.ui.screens

import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.launch
import site.lin4cre.foodscope.ui.MainViewModel
import site.lin4cre.foodscope.ui.theme.RoseAlert

@OptIn(ExperimentalLayoutApi::class)
@Composable
fun ProfileScreen(viewModel: MainViewModel) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val profile by viewModel.profile.collectAsState()
    val lightTheme by viewModel.lightTheme.collectAsState()
    val ukAllergens = viewModel.repo.datasets.methodology.ukAllergens

    var customTerms by remember(profile.excludedIngredients) {
        mutableStateOf(profile.excludedIngredients.joinToString(", "))
    }
    var maxSugars by remember(profile.maxSugarsPer100g) {
        mutableStateOf(profile.maxSugarsPer100g?.toString() ?: "")
    }
    var maxSalt by remember(profile.maxSaltPer100g) {
        mutableStateOf(profile.maxSaltPer100g?.toString() ?: "")
    }
    var actionFeedback by remember { mutableStateOf<String?>(null) }

    val exportLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.CreateDocument("application/json"),
    ) { uri ->
        if (uri == null) return@rememberLauncherForActivityResult
        scope.launch {
            runCatching {
                val backupJson = viewModel.exportBackupJson()
                context.contentResolver.openOutputStream(uri)?.bufferedWriter()?.use {
                    it.write(backupJson)
                }
                actionFeedback = "Backup exported to JSON successfully."
            }.onFailure {
                actionFeedback = "Export failed: ${it.message}"
            }
        }
    }

    val importLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.OpenDocument(),
    ) { uri ->
        if (uri == null) return@rememberLauncherForActivityResult
        runCatching {
            val content = context.contentResolver.openInputStream(uri)?.bufferedReader()?.readText()
                ?: throw IllegalStateException("Empty file")
            viewModel.importBackupJson(content)
            actionFeedback = "Backup restore triggered."
        }.onFailure {
            actionFeedback = "Import failed: ${it.message}"
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        Text(
            text = "Local Profile & Privacy",
            style = MaterialTheme.typography.headlineSmall,
            fontWeight = FontWeight.Bold,
        )
        Text(
            text = "All dietary preferences, scan history, and favourites stay strictly on your device. No account, tracking, or ads.",
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )

        if (actionFeedback != null) {
            Card(colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceVariant)) {
                Text(actionFeedback!!, modifier = Modifier.padding(10.dp), style = MaterialTheme.typography.bodySmall)
            }
        }

        // Allergen exclusions
        Card(
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
            border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline),
        ) {
            Column(
                modifier = Modifier.padding(14.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                Text("14 UK Allergens to Flag", fontWeight = FontWeight.Bold)
                FlowRow(
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                    verticalArrangement = Arrangement.spacedBy(4.dp),
                ) {
                    for (allergen in ukAllergens) {
                        val selected = profile.excludedAllergens.contains(allergen.id)
                        FilterChip(
                            selected = selected,
                            onClick = {
                                val next = if (selected) {
                                    profile.excludedAllergens - allergen.id
                                } else {
                                    profile.excludedAllergens + allergen.id
                                }
                                viewModel.saveProfile(profile.copy(excludedAllergens = next))
                            },
                            label = { Text(allergen.name) },
                        )
                    }
                }
            }
        }

        // Dietary & oil preferences
        Card(
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
            border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline),
        ) {
            Column(
                modifier = Modifier.padding(14.dp),
                verticalArrangement = Arrangement.spacedBy(6.dp),
            ) {
                Text("Dietary & Personal Ingredient Preferences", fontWeight = FontWeight.Bold)
                PreferenceToggleRow(
                    title = "Vegetarian only",
                    checked = profile.vegetarianOnly,
                    onCheckedChange = { viewModel.saveProfile(profile.copy(vegetarianOnly = it)) },
                )
                PreferenceToggleRow(
                    title = "Vegan only",
                    checked = profile.veganOnly,
                    onCheckedChange = { viewModel.saveProfile(profile.copy(veganOnly = it)) },
                )
                PreferenceToggleRow(
                    title = "Flag seed oils (preference only)",
                    checked = profile.avoidSeedOils,
                    onCheckedChange = { viewModel.saveProfile(profile.copy(avoidSeedOils = it)) },
                )
                PreferenceToggleRow(
                    title = "Flag palm oil",
                    checked = profile.avoidPalmOil,
                    onCheckedChange = { viewModel.saveProfile(profile.copy(avoidPalmOil = it)) },
                )
                PreferenceToggleRow(
                    title = "Flag artificial sweeteners",
                    checked = profile.avoidArtificialSweeteners,
                    onCheckedChange = { viewModel.saveProfile(profile.copy(avoidArtificialSweeteners = it)) },
                )

                OutlinedTextField(
                    value = customTerms,
                    onValueChange = { customTerms = it },
                    label = { Text("Custom excluded keywords (comma-separated)") },
                    modifier = Modifier.fillMaxWidth(),
                )
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(
                        value = maxSugars,
                        onValueChange = { maxSugars = it },
                        label = { Text("Max sugars g/100g") },
                        modifier = Modifier.weight(1f),
                    )
                    OutlinedTextField(
                        value = maxSalt,
                        onValueChange = { maxSalt = it },
                        label = { Text("Max salt g/100g") },
                        modifier = Modifier.weight(1f),
                    )
                }
                Button(
                    onClick = {
                        val terms = customTerms.split(",").map { it.trim() }.filter { it.isNotEmpty() }
                        viewModel.saveProfile(
                            profile.copy(
                                excludedIngredients = terms,
                                maxSugarsPer100g = maxSugars.toDoubleOrNull(),
                                maxSaltPer100g = maxSalt.toDoubleOrNull(),
                            ),
                        )
                    },
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Text("Save Thresholds & Keywords")
                }
            }
        }

        // Theme & Backup/Restore
        Card(
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
            border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline),
        ) {
            Column(
                modifier = Modifier.padding(14.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                Text("Appearance & Local Backup", fontWeight = FontWeight.Bold)
                PreferenceToggleRow(
                    title = "Light theme",
                    checked = lightTheme,
                    onCheckedChange = { viewModel.setLightTheme(it) },
                )
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedButton(
                        onClick = { exportLauncher.launch("foodscope-backup.json") },
                        modifier = Modifier.weight(1f),
                    ) {
                        Text("Export JSON")
                    }
                    OutlinedButton(
                        onClick = { importLauncher.launch(arrayOf("application/json")) },
                        modifier = Modifier.weight(1f),
                    ) {
                        Text("Import JSON")
                    }
                }
                OutlinedButton(
                    onClick = { viewModel.clearAllLocalData() },
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Text("Clear All Local Data", color = RoseAlert)
                }
            }
        }
    }
}

@Composable
private fun PreferenceToggleRow(
    title: String,
    checked: Boolean,
    onCheckedChange: (Boolean) -> Unit,
) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.SpaceBetween,
    ) {
        Text(title, style = MaterialTheme.typography.bodyMedium, modifier = Modifier.weight(1f))
        Switch(checked = checked, onCheckedChange = onCheckedChange)
    }
}
