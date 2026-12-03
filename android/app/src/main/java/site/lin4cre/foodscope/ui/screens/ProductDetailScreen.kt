package site.lin4cre.foodscope.ui.screens

import android.content.Intent
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.CompareArrows
import androidx.compose.material.icons.filled.Favorite
import androidx.compose.material.icons.filled.FavoriteBorder
import androidx.compose.material.icons.filled.Share
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import coil.compose.AsyncImage
import site.lin4cre.foodscope.ui.MainViewModel
import site.lin4cre.foodscope.ui.ProductUiState
import site.lin4cre.foodscope.ui.theme.AmberNotice
import site.lin4cre.foodscope.ui.theme.EmeraldAccent
import site.lin4cre.foodscope.ui.theme.RoseAlert

@Composable
fun ProductDetailScreen(
    viewModel: MainViewModel,
    onBack: () -> Unit,
    onOpenCompare: () -> Unit,
) {
    val state by viewModel.productState.collectAsState()
    val context = LocalContext.current

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            IconButton(onClick = onBack) {
                Icon(Icons.AutoMirrored.Filled.ArrowBack, contentDescription = "Back to scanner")
            }
            Text(
                text = "Product Analysis",
                style = MaterialTheme.typography.titleLarge,
                fontWeight = FontWeight.Bold,
            )
        }

        when (val ui = state) {
            ProductUiState.Idle -> {
                Text(
                    text = "Scan a barcode or evaluate a label to inspect full evidence-based breakdowns.",
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
            is ProductUiState.Loading -> {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                ) {
                    CircularProgressIndicator(modifier = Modifier.size(24.dp))
                    Text(ui.label)
                }
            }
            is ProductUiState.Error -> {
                Card(
                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                    border = BorderStroke(1.dp, RoseAlert),
                ) {
                    Column(modifier = Modifier.padding(14.dp)) {
                        Text("Lookup unavailable", fontWeight = FontWeight.Bold, color = RoseAlert)
                        Text(ui.message, style = MaterialTheme.typography.bodyMedium)
                    }
                }
            }
            is ProductUiState.Ready -> {
                val report = ui.report
                val product = report.product
                val analysis = report.analysis

                if (ui.fromOfflineCache) {
                    Card(
                        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceVariant),
                    ) {
                        Text(
                            text = "Showing offline cached snapshot (retrieved ${product.source.fetchedAtIso}).",
                            modifier = Modifier.padding(10.dp),
                            style = MaterialTheme.typography.labelMedium,
                            color = AmberNotice,
                        )
                    }
                }

                // Header card
                Card(
                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                    border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline),
                ) {
                    Column(
                        modifier = Modifier.padding(14.dp),
                        verticalArrangement = Arrangement.spacedBy(10.dp),
                    ) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(12.dp),
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            if (!product.imageUrl.isNullOrBlank()) {
                                AsyncImage(
                                    model = product.imageUrl,
                                    contentDescription = product.productName ?: "Product image",
                                    modifier = Modifier.size(64.dp),
                                )
                            }
                            Column(modifier = Modifier.weight(1f)) {
                                Text(
                                    text = product.productName ?: "Unnamed Product (${product.barcode})",
                                    style = MaterialTheme.typography.titleMedium,
                                    fontWeight = FontWeight.Bold,
                                )
                                Text(
                                    text = "${product.brand ?: "Unknown brand"} · ${product.barcode}",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                                )
                            }
                        }

                        // Score banner
                        val scoreColor = when {
                            !analysis.calculable -> AmberNotice
                            (analysis.overallScore ?: 0) >= 65 -> EmeraldAccent
                            (analysis.overallScore ?: 0) >= 40 -> AmberNotice
                            else -> RoseAlert
                        }
                        Card(
                            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceVariant),
                            border = BorderStroke(1.dp, scoreColor.copy(alpha = 0.5f)),
                        ) {
                            Column(modifier = Modifier.padding(12.dp)) {
                                Text(
                                    text = if (analysis.calculable) {
                                        "FoodScope Score: ${analysis.overallScore}/100 — ${analysis.band?.label ?: ""}"
                                    } else {
                                        "Insufficient data for a reliable FoodScope Score."
                                    },
                                    style = MaterialTheme.typography.titleMedium,
                                    fontWeight = FontWeight.Bold,
                                    color = scoreColor,
                                )
                                Text(
                                    text = "Confidence: ${analysis.confidence.uppercase()} · Source completeness: ${analysis.dataCompleteness}",
                                    style = MaterialTheme.typography.labelSmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                                )
                                Text(
                                    text = "Nutrition ${analysis.components.nutritionScore ?: "—"}/${analysis.components.nutritionMax} · NOVA ${analysis.components.processingScore ?: "—"}/${analysis.components.processingMax} · Additives ${analysis.components.additiveContextScore ?: "—"}/${analysis.components.additiveContextMax}",
                                    style = MaterialTheme.typography.bodySmall,
                                )
                            }
                        }

                        // Action buttons
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                        ) {
                            OutlinedButton(
                                onClick = { viewModel.toggleFavourite(report) },
                                modifier = Modifier.weight(1f),
                            ) {
                                Icon(
                                    if (ui.isFavourite) Icons.Default.Favorite else Icons.Default.FavoriteBorder,
                                    contentDescription = "Save favourite",
                                )
                                Spacer(Modifier.padding(2.dp))
                                Text(if (ui.isFavourite) "Saved" else "Save")
                            }
                            OutlinedButton(
                                onClick = {
                                    viewModel.setCompareSlot(slotA = true, report = report)
                                    onOpenCompare()
                                },
                                modifier = Modifier.weight(1f),
                            ) {
                                Icon(Icons.Default.CompareArrows, contentDescription = "Compare")
                                Spacer(Modifier.padding(2.dp))
                                Text("Compare")
                            }
                            IconButton(
                                onClick = {
                                    val shareIntent = Intent(Intent.ACTION_SEND).apply {
                                        type = "text/plain"
                                        putExtra(
                                            Intent.EXTRA_TEXT,
                                            "FoodScope Report: ${product.productName ?: product.barcode} (${analysis.statusMessage}) — https://foodscope-linacres-projects.vercel.app/product/${product.barcode}",
                                        )
                                    }
                                    context.startActivity(Intent.createChooser(shareIntent, "Share FoodScope summary"))
                                },
                            ) {
                                Icon(Icons.Default.Share, contentDescription = "Share product summary")
                            }
                        }
                    }
                }

                // Personal Food Profile compatibility
                SectionCard(title = "Personal Food Profile Match") {
                    Text(
                        text = ui.compatibility.headline,
                        fontWeight = FontWeight.SemiBold,
                        color = if (ui.compatibility.status == "compatible") EmeraldAccent else AmberNotice,
                    )
                    for (flag in ui.compatibility.flags) {
                        Text(
                            text = "• ${flag.message}",
                            style = MaterialTheme.typography.bodySmall,
                            color = if (flag.severity == "high") RoseAlert else MaterialTheme.colorScheme.onSurface,
                        )
                    }
                    Text(
                        text = ui.compatibility.safetyNotice,
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }

                // Allergens
                SectionCard(title = "14 UK Allergens & Precautionary Notices") {
                    if (analysis.allergens.declared.isNotEmpty()) {
                        Text(
                            text = "Declared: ${analysis.allergens.declared.joinToString(", ") { it.name }}",
                            fontWeight = FontWeight.SemiBold,
                            color = RoseAlert,
                        )
                    }
                    if (analysis.allergens.inferred.isNotEmpty()) {
                        Text(
                            text = "Inferred from ingredients: ${analysis.allergens.inferred.joinToString(", ") { it.name }}",
                            color = AmberNotice,
                        )
                    }
                    if (analysis.allergens.precautionary.isNotEmpty()) {
                        Text(
                            text = "May contain / traces: ${analysis.allergens.precautionary.joinToString(", ") { it.name }}",
                            color = AmberNotice,
                        )
                    }
                    if (analysis.allergens.declared.isEmpty() && analysis.allergens.inferred.isEmpty() && analysis.allergens.precautionary.isEmpty()) {
                        Text(
                            text = if (analysis.allergens.hasIngredientsOrAllergenData) {
                                "No UK 14 regulated allergens identified in available source data."
                            } else {
                                "No allergen or ingredient data available."
                            },
                            style = MaterialTheme.typography.bodySmall,
                        )
                    }
                    Text(
                        text = analysis.allergens.disclaimer,
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }

                // UK NPM & NOVA
                SectionCard(title = "Nutrition (UK NPM 2004/5) & NOVA Processing") {
                    Text(text = analysis.nova.label, fontWeight = FontWeight.SemiBold)
                    Text(text = analysis.nova.explanation, style = MaterialTheme.typography.bodySmall)
                    if (analysis.npm.calculable) {
                        Text(
                            text = "UK NPM Net Score: ${analysis.npm.netScore} (A-points ${analysis.npm.aPoints?.total}, C-points ${analysis.npm.cPoints?.total})",
                            style = MaterialTheme.typography.bodySmall,
                        )
                    } else {
                        Text(
                            text = "UK NPM missing fields: ${analysis.npm.missingRequiredNutrients.joinToString(", ")}",
                            style = MaterialTheme.typography.bodySmall,
                            color = AmberNotice,
                        )
                    }
                    for (pos in analysis.positives) {
                        Text("✓ $pos", style = MaterialTheme.typography.bodySmall, color = EmeraldAccent)
                    }
                    for (con in analysis.concerns) {
                        Text("! $con", style = MaterialTheme.typography.bodySmall, color = AmberNotice)
                    }
                }

                // Additives & Oils
                SectionCard(title = "Additives (UK FSA / EFSA) & Oils") {
                    if (analysis.additives.isEmpty()) {
                        Text(
                            text = "No E-numbers detected in source tags or ingredient text.",
                            style = MaterialTheme.typography.bodySmall,
                        )
                    } else {
                        for (add in analysis.additives) {
                            Text(
                                text = "${add.code} — ${add.name}",
                                fontWeight = FontWeight.SemiBold,
                            )
                            Text(
                                text = "GB: ${add.gbStatus} · NI/EU: ${add.niEuStatus} · ${add.efsaAdiLabel}",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                        }
                    }
                    if (analysis.oils.isNotEmpty()) {
                        Text(
                            text = "Oils detected (preference tracking only): ${analysis.oils.joinToString(", ") { it.name }}",
                            style = MaterialTheme.typography.bodySmall,
                        )
                    }
                }

                // Laboratory & Contaminant boundary
                SectionCard(title = "Laboratory & Contaminant Boundary") {
                    Text(
                        text = report.laboratoryFindingsStatus,
                        fontWeight = FontWeight.SemiBold,
                        style = MaterialTheme.typography.bodySmall,
                    )
                    Text(
                        text = "FoodScope never extrapolates general heavy-metal or microplastic studies to a specific retail batch without a traceable laboratory report.",
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }

                // Ingredients raw text & attribution
                SectionCard(title = "Ingredients & Source Attribution") {
                    Text(
                        text = product.ingredientsText ?: "Ingredients list not available in Open Food Facts.",
                        style = MaterialTheme.typography.bodySmall,
                    )
                    Text(
                        text = "Source: ${product.source.sourceName} · ${product.source.sourceRecordUrl}",
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }

                if (report.alternatives.isNotEmpty()) {
                    SectionCard(title = "Higher-Scoring Comparable Category Options") {
                        for (alt in report.alternatives) {
                            Card(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clickable {
                                        viewModel.lookupBarcode(alt.barcode)
                                    },
                                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceVariant),
                            ) {
                                Column(modifier = Modifier.padding(10.dp)) {
                                    Text(alt.productName, fontWeight = FontWeight.SemiBold)
                                    Text(
                                        text = "${alt.brand ?: "Unknown"} · ${alt.reason}",
                                        style = MaterialTheme.typography.bodySmall,
                                        color = EmeraldAccent,
                                    )
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun SectionCard(
    title: String,
    content: @Composable () -> Unit,
) {
    Card(
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline),
        modifier = Modifier.fillMaxWidth(),
    ) {
        Column(
            modifier = Modifier.padding(14.dp),
            verticalArrangement = Arrangement.spacedBy(6.dp),
        ) {
            Text(
                text = title,
                style = MaterialTheme.typography.titleSmall,
                fontWeight = FontWeight.Bold,
                color = MaterialTheme.colorScheme.primary,
            )
            content()
        }
    }
}
