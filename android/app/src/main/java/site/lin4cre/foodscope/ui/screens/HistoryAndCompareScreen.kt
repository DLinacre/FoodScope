package site.lin4cre.foodscope.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.clickable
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
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import site.lin4cre.foodscope.core.ProductAnalysisReport
import site.lin4cre.foodscope.ui.MainViewModel
import site.lin4cre.foodscope.ui.theme.EmeraldAccent

private enum class SavedTab { HISTORY, FAVOURITES, COMPARE }

@Composable
fun HistoryAndCompareScreen(
    viewModel: MainViewModel,
    onOpenProductDetail: () -> Unit,
) {
    val history by viewModel.history.collectAsState()
    val favourites by viewModel.favourites.collectAsState()
    val compareA by viewModel.compareA.collectAsState()
    val compareB by viewModel.compareB.collectAsState()
    var tab by remember { mutableStateOf(SavedTab.HISTORY) }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        Text(
            text = "Saved & Compare",
            style = MaterialTheme.typography.headlineSmall,
            fontWeight = FontWeight.Bold,
        )

        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            FilterChip(
                selected = tab == SavedTab.HISTORY,
                onClick = { tab = SavedTab.HISTORY },
                label = { Text("History (${history.size})") },
            )
            FilterChip(
                selected = tab == SavedTab.FAVOURITES,
                onClick = { tab = SavedTab.FAVOURITES },
                label = { Text("Favourites (${favourites.size})") },
            )
            FilterChip(
                selected = tab == SavedTab.COMPARE,
                onClick = { tab = SavedTab.COMPARE },
                label = { Text("Compare") },
            )
        }

        when (tab) {
            SavedTab.HISTORY -> {
                if (history.isEmpty()) {
                    Text(
                        text = "No local scan history yet. Scan or look up a product to record it locally.",
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                } else {
                    for (item in history) {
                        ProductSummaryRow(
                            report = item,
                            onOpen = {
                                viewModel.openReportDirectly(item)
                                onOpenProductDetail()
                            },
                            onSetA = { viewModel.setCompareSlot(true, item) },
                            onSetB = { viewModel.setCompareSlot(false, item) },
                        )
                    }
                }
            }

            SavedTab.FAVOURITES -> {
                if (favourites.isEmpty()) {
                    Text(
                        text = "No saved favourites yet. Tap Save on any product report.",
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                } else {
                    for (item in favourites) {
                        ProductSummaryRow(
                            report = item,
                            onOpen = {
                                viewModel.openReportDirectly(item)
                                onOpenProductDetail()
                            },
                            onSetA = { viewModel.setCompareSlot(true, item) },
                            onSetB = { viewModel.setCompareSlot(false, item) },
                        )
                    }
                }
            }

            SavedTab.COMPARE -> {
                Card(
                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                    border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline),
                ) {
                    Column(
                        modifier = Modifier.padding(14.dp),
                        verticalArrangement = Arrangement.spacedBy(10.dp),
                    ) {
                        Text(
                            text = "Side-by-Side Comparison",
                            style = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.Bold,
                        )
                        Text(
                            text = "Assign Product A and Product B from History, Favourites, or any Product Detail view.",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                        if (compareA == null || compareB == null) {
                            Text(
                                text = "Selected: A = ${compareA?.product?.productName ?: "None"} | B = ${compareB?.product?.productName ?: "None"}",
                                style = MaterialTheme.typography.bodySmall,
                            )
                        } else {
                            CompareRow("Product", compareA!!.product.productName ?: compareA!!.product.barcode, compareB!!.product.productName ?: compareB!!.product.barcode)
                            CompareRow("FoodScope Score", compareA!!.analysis.overallScore?.let { "$it/100" } ?: "Insufficient", compareB!!.analysis.overallScore?.let { "$it/100" } ?: "Insufficient")
                            CompareRow("UK NPM Net", compareA!!.analysis.npm.netScore?.toString() ?: "—", compareB!!.analysis.npm.netScore?.toString() ?: "—")
                            CompareRow("NOVA Group", compareA!!.analysis.nova.group?.toString() ?: "Unavailable", compareB!!.analysis.nova.group?.toString() ?: "Unavailable")
                            CompareRow("Sugars / 100g", compareA!!.product.nutriments.sugarsG?.let { "$it g" } ?: "—", compareB!!.product.nutriments.sugarsG?.let { "$it g" } ?: "—")
                            CompareRow("Salt / 100g", compareA!!.product.nutriments.saltG?.let { "$it g" } ?: "—", compareB!!.product.nutriments.saltG?.let { "$it g" } ?: "—")
                            CompareRow("Sat Fat / 100g", compareA!!.product.nutriments.saturatedFatG?.let { "$it g" } ?: "—", compareB!!.product.nutriments.saturatedFatG?.let { "$it g" } ?: "—")
                            CompareRow("Additives", "${compareA!!.analysis.additives.size}", "${compareB!!.analysis.additives.size}")
                            CompareRow("Declared Allergens", "${compareA!!.analysis.allergens.declared.size}", "${compareB!!.analysis.allergens.declared.size}")
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun ProductSummaryRow(
    report: ProductAnalysisReport,
    onOpen: () -> Unit,
    onSetA: () -> Unit,
    onSetB: () -> Unit,
) {
    Card(
        modifier = Modifier
            .fillMaxWidth()
            .clickable(onClick = onOpen),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
        border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline),
    ) {
        Column(
            modifier = Modifier.padding(12.dp),
            verticalArrangement = Arrangement.spacedBy(6.dp),
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
            ) {
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = report.product.productName ?: "Unnamed (${report.product.barcode})",
                        fontWeight = FontWeight.SemiBold,
                    )
                    Text(
                        text = "${report.product.brand ?: "Unknown"} · ${report.product.barcode}",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
                Text(
                    text = report.analysis.overallScore?.let { "$it/100" } ?: "No Score",
                    fontWeight = FontWeight.Bold,
                    color = EmeraldAccent,
                )
            }
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedButton(onClick = onSetA) { Text("Set A") }
                OutlinedButton(onClick = onSetB) { Text("Set B") }
            }
        }
    }
}

@Composable
private fun CompareRow(label: String, aVal: String, bVal: String) {
    Column(modifier = Modifier.fillMaxWidth().padding(vertical = 4.dp)) {
        Text(label, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.primary)
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Text(aVal, modifier = Modifier.weight(1f), style = MaterialTheme.typography.bodySmall)
            Text(bVal, modifier = Modifier.weight(1f), style = MaterialTheme.typography.bodySmall)
        }
    }
}
