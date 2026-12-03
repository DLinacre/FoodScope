package site.lin4cre.foodscope.ui

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import site.lin4cre.foodscope.core.NormalizedProduct
import site.lin4cre.foodscope.core.NutrimentValuesPer100g
import site.lin4cre.foodscope.core.OcrParsedLabel
import site.lin4cre.foodscope.core.PersonalFoodProfile
import site.lin4cre.foodscope.core.ProductAnalysisReport
import site.lin4cre.foodscope.core.ProfileCompatibilityResult
import site.lin4cre.foodscope.data.FoodScopeRepository
import site.lin4cre.foodscope.data.LookupOutcome
import site.lin4cre.foodscope.data.OffSearchResult

sealed class ProductUiState {
    data object Idle : ProductUiState()
    data class Loading(val label: String) : ProductUiState()
    data class Ready(
        val report: ProductAnalysisReport,
        val compatibility: ProfileCompatibilityResult,
        val isFavourite: Boolean,
        val fromOfflineCache: Boolean,
    ) : ProductUiState()
    data class Error(val message: String) : ProductUiState()
}

class MainViewModel(application: Application) : AndroidViewModel(application) {
    val repo = FoodScopeRepository(application)

    val profile: StateFlow<PersonalFoodProfile> = repo.prefs.profileFlow
        .stateIn(viewModelScope, SharingStarted.Eagerly, PersonalFoodProfile())

    val lightTheme: StateFlow<Boolean> = repo.prefs.lightThemeFlow
        .stateIn(viewModelScope, SharingStarted.Eagerly, false)

    val history: StateFlow<List<ProductAnalysisReport>> = repo.historyFlow
        .stateIn(viewModelScope, SharingStarted.Eagerly, emptyList())

    val favourites: StateFlow<List<ProductAnalysisReport>> = repo.favouritesFlow
        .stateIn(viewModelScope, SharingStarted.Eagerly, emptyList())

    private val _productState = MutableStateFlow<ProductUiState>(ProductUiState.Idle)
    val productState: StateFlow<ProductUiState> = _productState.asStateFlow()

    private val _searchResults = MutableStateFlow<List<NormalizedProduct>>(emptyList())
    val searchResults: StateFlow<List<NormalizedProduct>> = _searchResults.asStateFlow()

    private val _searchStatus = MutableStateFlow<String?>(null)
    val searchStatus: StateFlow<String?> = _searchStatus.asStateFlow()

    private val _ocrParsed = MutableStateFlow<OcrParsedLabel?>(null)
    val ocrParsed: StateFlow<OcrParsedLabel?> = _ocrParsed.asStateFlow()

    private val _compareA = MutableStateFlow<ProductAnalysisReport?>(null)
    val compareA: StateFlow<ProductAnalysisReport?> = _compareA.asStateFlow()

    private val _compareB = MutableStateFlow<ProductAnalysisReport?>(null)
    val compareB: StateFlow<ProductAnalysisReport?> = _compareB.asStateFlow()

    private val _statusBanner = MutableStateFlow<String?>(null)
    val statusBanner: StateFlow<String?> = _statusBanner.asStateFlow()

    fun clearStatusBanner() {
        _statusBanner.value = null
    }

    fun lookupBarcode(barcode: String, onReady: () -> Unit = {}) {
        viewModelScope.launch {
            _productState.value = ProductUiState.Loading("Fetching verified record for $barcode…")
            when (val outcome = repo.lookupBarcode(barcode)) {
                is LookupOutcome.Ready -> {
                    val compat = repo.engine.evaluateProfileCompatibility(
                        outcome.report.product,
                        outcome.report.analysis,
                        profile.value,
                    )
                    val isFav = repo.isFavourite(outcome.report.product.barcode)
                    _productState.value = ProductUiState.Ready(
                        report = outcome.report,
                        compatibility = compat,
                        isFavourite = isFav,
                        fromOfflineCache = outcome.fromOfflineCache,
                    )
                    onReady()
                }
                is LookupOutcome.Failed -> {
                    _productState.value = ProductUiState.Error(outcome.message)
                }
            }
        }
    }

    fun openReportDirectly(report: ProductAnalysisReport) {
        viewModelScope.launch {
            val compat = repo.engine.evaluateProfileCompatibility(
                report.product,
                report.analysis,
                profile.value,
            )
            val isFav = repo.isFavourite(report.product.barcode)
            _productState.value = ProductUiState.Ready(
                report = report,
                compatibility = compat,
                isFavourite = isFav,
                fromOfflineCache = false,
            )
        }
    }

    fun searchProducts(query: String) {
        val clean = query.trim()
        if (clean.length < 2) {
            _searchStatus.value = "Enter at least 2 characters to search Open Food Facts."
            return
        }
        viewModelScope.launch {
            _searchStatus.value = "Searching Open Food Facts…"
            when (val res = repo.searchProducts(clean)) {
                is OffSearchResult.Success -> {
                    _searchResults.value = res.products
                    _searchStatus.value = if (res.products.isEmpty()) {
                        "No matching products found."
                    } else {
                        "${res.products.size} matching product(s) found."
                    }
                }
                is OffSearchResult.RateLimited -> {
                    _searchStatus.value = "Rate limit reached. Retry in ${res.retryAfterSeconds}s."
                }
                is OffSearchResult.Error -> {
                    _searchStatus.value = "Search failed: ${res.message}"
                }
            }
        }
    }

    fun parseOcrText(rawText: String) {
        _ocrParsed.value = repo.engine.parseIngredientLabelText(rawText)
    }

    fun clearOcrParsed() {
        _ocrParsed.value = null
    }

    fun evaluateManualOcr(
        productName: String?,
        ingredientsText: String,
        nutriments: NutrimentValuesPer100g,
        onReady: () -> Unit,
    ) {
        val report = repo.evaluateManualOcr(productName, ingredientsText, nutriments)
        val compat = repo.engine.evaluateProfileCompatibility(report.product, report.analysis, profile.value)
        _productState.value = ProductUiState.Ready(
            report = report,
            compatibility = compat,
            isFavourite = false,
            fromOfflineCache = false,
        )
        onReady()
    }

    fun toggleFavourite(report: ProductAnalysisReport) {
        viewModelScope.launch {
            val saved = repo.toggleFavourite(report)
            val current = _productState.value
            if (current is ProductUiState.Ready && current.report.product.barcode == report.product.barcode) {
                _productState.value = current.copy(isFavourite = saved)
            }
            _statusBanner.value = if (saved) "Saved to Favourites." else "Removed from Favourites."
        }
    }

    fun setCompareSlot(slotA: Boolean, report: ProductAnalysisReport) {
        if (slotA) _compareA.value = report else _compareB.value = report
        _statusBanner.value = if (slotA) "Set as Product A in Compare." else "Set as Product B in Compare."
    }

    fun saveProfile(updated: PersonalFoodProfile) {
        viewModelScope.launch {
            repo.prefs.saveProfile(updated)
            val current = _productState.value
            if (current is ProductUiState.Ready) {
                val compat = repo.engine.evaluateProfileCompatibility(
                    current.report.product,
                    current.report.analysis,
                    updated,
                )
                _productState.value = current.copy(compatibility = compat)
            }
            _statusBanner.value = "Local food profile updated."
        }
    }

    fun setLightTheme(enabled: Boolean) {
        viewModelScope.launch {
            repo.prefs.setLightTheme(enabled)
        }
    }

    suspend fun exportBackupJson(): String = repo.exportBackupJson()

    fun importBackupJson(rawJson: String) {
        viewModelScope.launch {
            val res = repo.importBackupJson(rawJson)
            _statusBanner.value = res.getOrElse { "Import failed: ${it.message}" }
        }
    }

    fun clearAllLocalData() {
        viewModelScope.launch {
            repo.clearAllLocalData()
            _compareA.value = null
            _compareB.value = null
            _statusBanner.value = "All local cache, history, favourites, and profile data cleared."
        }
    }
}
