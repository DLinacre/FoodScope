package site.lin4cre.foodscope

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Bookmarks
import androidx.compose.material.icons.filled.MenuBook
import androidx.compose.material.icons.filled.Person
import androidx.compose.material.icons.filled.QrCodeScanner
import androidx.compose.material3.Badge
import androidx.compose.material3.BadgedBox
import androidx.compose.material3.Icon
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import site.lin4cre.foodscope.ui.AppUpdateUiState
import site.lin4cre.foodscope.ui.MainViewModel
import site.lin4cre.foodscope.ui.screens.ExploreScreen
import site.lin4cre.foodscope.ui.screens.HistoryAndCompareScreen
import site.lin4cre.foodscope.ui.screens.ProductDetailScreen
import site.lin4cre.foodscope.ui.screens.ProfileScreen
import site.lin4cre.foodscope.ui.screens.ScanScreen
import site.lin4cre.foodscope.ui.theme.FoodScopeTheme

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            FoodScopeRoot()
        }
    }
}

@Composable
private fun FoodScopeRoot(viewModel: MainViewModel = viewModel()) {
    val lightTheme by viewModel.lightTheme.collectAsState()
    val statusBanner by viewModel.statusBanner.collectAsState()
    val updateState by viewModel.updateState.collectAsState()
    val hasUpdate = updateState is AppUpdateUiState.Available || updateState is AppUpdateUiState.ReadyToInstall
    val snackbarHostState = remember { SnackbarHostState() }
    val navController = rememberNavController()
    val navBackStack by navController.currentBackStackEntryAsState()
    val currentRoute = navBackStack?.destination?.route ?: "scan"

    LaunchedEffect(statusBanner) {
        val msg = statusBanner
        if (msg != null) {
            snackbarHostState.showSnackbar(msg)
            viewModel.clearStatusBanner()
        }
    }

    FoodScopeTheme(lightTheme = lightTheme) {
        Scaffold(
            snackbarHost = { SnackbarHost(snackbarHostState) },
            bottomBar = {
                NavigationBar {
                    NavigationBarItem(
                        selected = currentRoute == "scan" || currentRoute == "product",
                        onClick = {
                            navController.navigate("scan") { launchSingleTop = true }
                        },
                        icon = { Icon(Icons.Default.QrCodeScanner, contentDescription = "Scanner") },
                        label = { Text("Scan") },
                    )
                    NavigationBarItem(
                        selected = currentRoute == "saved",
                        onClick = {
                            navController.navigate("saved") { launchSingleTop = true }
                        },
                        icon = { Icon(Icons.Default.Bookmarks, contentDescription = "History and Compare") },
                        label = { Text("Saved") },
                    )
                    NavigationBarItem(
                        selected = currentRoute == "explore",
                        onClick = {
                            navController.navigate("explore") { launchSingleTop = true }
                        },
                        icon = { Icon(Icons.Default.MenuBook, contentDescription = "Evidence Reference") },
                        label = { Text("Reference") },
                    )
                    NavigationBarItem(
                        selected = currentRoute == "profile",
                        onClick = {
                            navController.navigate("profile") { launchSingleTop = true }
                        },
                        icon = {
                            BadgedBox(badge = { if (hasUpdate) Badge() }) {
                                Icon(Icons.Default.Person, contentDescription = "Local Profile and Privacy")
                            }
                        },
                        label = { Text("Profile") },
                    )
                }
            },
        ) { innerPadding ->
            NavHost(
                navController = navController,
                startDestination = "scan",
                modifier = Modifier.padding(innerPadding),
            ) {
                composable("scan") {
                    ScanScreen(
                        viewModel = viewModel,
                        onOpenProductDetail = {
                            navController.navigate("product") { launchSingleTop = true }
                        },
                    )
                }
                composable("product") {
                    ProductDetailScreen(
                        viewModel = viewModel,
                        onBack = { navController.popBackStack() },
                        onOpenCompare = {
                            navController.navigate("saved") { launchSingleTop = true }
                        },
                    )
                }
                composable("saved") {
                    HistoryAndCompareScreen(
                        viewModel = viewModel,
                        onOpenProductDetail = {
                            navController.navigate("product") { launchSingleTop = true }
                        },
                    )
                }
                composable("explore") {
                    ExploreScreen(viewModel = viewModel)
                }
                composable("profile") {
                    ProfileScreen(viewModel = viewModel)
                }
            }
        }
    }
}
