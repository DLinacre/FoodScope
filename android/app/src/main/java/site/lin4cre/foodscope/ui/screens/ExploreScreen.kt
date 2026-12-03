package site.lin4cre.foodscope.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import site.lin4cre.foodscope.ui.MainViewModel

private enum class ExploreTab { ADDITIVES, INGREDIENTS, RESEARCH, SOURCES }

@Composable
fun ExploreScreen(viewModel: MainViewModel) {
    val datasets = viewModel.repo.datasets
    var tab by remember { mutableStateOf(ExploreTab.ADDITIVES) }
    var filterQuery by remember { mutableStateOf("") }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        Text(
            text = "Evidence Reference",
            style = MaterialTheme.typography.headlineSmall,
            fontWeight = FontWeight.Bold,
        )

        Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            FilterChip(
                selected = tab == ExploreTab.ADDITIVES,
                onClick = { tab = ExploreTab.ADDITIVES },
                label = { Text("Additives") },
            )
            FilterChip(
                selected = tab == ExploreTab.INGREDIENTS,
                onClick = { tab = ExploreTab.INGREDIENTS },
                label = { Text("Ingredients") },
            )
            FilterChip(
                selected = tab == ExploreTab.RESEARCH,
                onClick = { tab = ExploreTab.RESEARCH },
                label = { Text("Research") },
            )
            FilterChip(
                selected = tab == ExploreTab.SOURCES,
                onClick = { tab = ExploreTab.SOURCES },
                label = { Text("Sources") },
            )
        }

        if (tab == ExploreTab.ADDITIVES || tab == ExploreTab.INGREDIENTS) {
            OutlinedTextField(
                value = filterQuery,
                onValueChange = { filterQuery = it },
                label = { Text("Filter by E-number, name, or keyword") },
                singleLine = true,
                modifier = Modifier.fillMaxWidth(),
            )
        }

        when (tab) {
            ExploreTab.ADDITIVES -> {
                val q = filterQuery.trim().lowercase()
                val items = datasets.additivesDataset.additives.filter {
                    q.isEmpty() ||
                        it.eNumber.lowercase().contains(q) ||
                        it.name.lowercase().contains(q) ||
                        it.category.lowercase().contains(q)
                }
                for (add in items) {
                    Card(
                        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline),
                        modifier = Modifier.fillMaxWidth(),
                    ) {
                        Column(
                            modifier = Modifier.padding(12.dp),
                            verticalArrangement = Arrangement.spacedBy(4.dp),
                        ) {
                            Text("${add.eNumber} — ${add.name}", fontWeight = FontWeight.Bold)
                            Text(
                                text = "GB: ${add.gbStatus} · NI/EU: ${add.niEuStatus}",
                                style = MaterialTheme.typography.labelSmall,
                                color = MaterialTheme.colorScheme.primary,
                            )
                            Text("EFSA ADI: ${add.efsaAdiLabel}", style = MaterialTheme.typography.bodySmall)
                            Text(
                                text = add.scientificSummary,
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                        }
                    }
                }
            }

            ExploreTab.INGREDIENTS -> {
                val q = filterQuery.trim().lowercase()
                val items = datasets.ingredientsDataset.ingredients.filter {
                    q.isEmpty() ||
                        it.name.lowercase().contains(q) ||
                        it.group.lowercase().contains(q) ||
                        it.plainEnglish.lowercase().contains(q)
                }
                for (ing in items) {
                    Card(
                        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline),
                        modifier = Modifier.fillMaxWidth(),
                    ) {
                        Column(
                            modifier = Modifier.padding(12.dp),
                            verticalArrangement = Arrangement.spacedBy(4.dp),
                        ) {
                            Text(ing.name, fontWeight = FontWeight.Bold)
                            Text(
                                text = "${ing.group}${if (ing.isSeedOil) " · Seed Oil Filter" else ""}",
                                style = MaterialTheme.typography.labelSmall,
                                color = MaterialTheme.colorScheme.primary,
                            )
                            Text(ing.plainEnglish, style = MaterialTheme.typography.bodySmall)
                            Text(
                                text = "Regulatory: ${ing.regulatoryStatus}",
                                style = MaterialTheme.typography.labelSmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                        }
                    }
                }
            }

            ExploreTab.RESEARCH -> {
                Card(
                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceVariant),
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Text(
                        text = datasets.contaminantsDataset.policy,
                        modifier = Modifier.padding(12.dp),
                        style = MaterialTheme.typography.bodySmall,
                    )
                }
                for (c in datasets.contaminantsDataset.contaminants) {
                    Card(
                        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline),
                        modifier = Modifier.fillMaxWidth(),
                    ) {
                        Column(
                            modifier = Modifier.padding(12.dp),
                            verticalArrangement = Arrangement.spacedBy(4.dp),
                        ) {
                            Text("${c.name} (${c.category})", fontWeight = FontWeight.Bold)
                            Text(
                                text = "EFSA Reference: ${c.efsaReferenceValue}",
                                style = MaterialTheme.typography.labelSmall,
                                color = MaterialTheme.colorScheme.primary,
                            )
                            Text(c.summary, style = MaterialTheme.typography.bodySmall)
                            Text(
                                text = "Source: ${c.sourceName}",
                                style = MaterialTheme.typography.labelSmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                        }
                    }
                }
            }

            ExploreTab.SOURCES -> {
                Card(
                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                    border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline),
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                        Text(
                            text = "${datasets.methodology.title} (v${datasets.methodology.methodologyVersion})",
                            fontWeight = FontWeight.Bold,
                        )
                        Text(datasets.methodology.disclaimer, style = MaterialTheme.typography.bodySmall)
                    }
                }
                for (src in datasets.sourcesManifest.sources) {
                    Card(
                        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline),
                        modifier = Modifier.fillMaxWidth(),
                    ) {
                        Column(
                            modifier = Modifier.padding(12.dp),
                            verticalArrangement = Arrangement.spacedBy(4.dp),
                        ) {
                            Text(src.name, fontWeight = FontWeight.Bold)
                            Text(
                                text = "${src.provider} · ${src.jurisdiction}",
                                style = MaterialTheme.typography.labelSmall,
                                color = MaterialTheme.colorScheme.primary,
                            )
                            Text("Licence: ${src.licence}", style = MaterialTheme.typography.bodySmall)
                            Text(
                                text = src.limitations,
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                        }
                    }
                }
            }
        }
    }
}
