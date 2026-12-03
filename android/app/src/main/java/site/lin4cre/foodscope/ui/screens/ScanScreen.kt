package site.lin4cre.foodscope.ui.screens

import android.Manifest
import android.content.pm.PackageManager
import android.net.Uri
import android.util.Log
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.annotation.OptIn
import androidx.camera.core.Camera
import androidx.camera.core.CameraSelector
import androidx.camera.core.ExperimentalGetImage
import androidx.camera.core.ImageAnalysis
import androidx.camera.core.Preview
import androidx.camera.lifecycle.ProcessCameraProvider
import androidx.camera.view.PreviewView
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.CameraAlt
import androidx.compose.material.icons.filled.FlashlightOff
import androidx.compose.material.icons.filled.FlashlightOn
import androidx.compose.material.icons.filled.PhotoLibrary
import androidx.compose.material.icons.filled.QrCodeScanner
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.TextSnippet
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Slider
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.core.content.ContextCompat
import androidx.lifecycle.compose.LocalLifecycleOwner
import com.google.mlkit.vision.barcode.BarcodeScanning
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.text.TextRecognition
import com.google.mlkit.vision.text.latin.TextRecognizerOptions
import site.lin4cre.foodscope.core.NutrimentValuesPer100g
import site.lin4cre.foodscope.ui.MainViewModel
import java.util.concurrent.Executors

private enum class ScanMode { BARCODE, OCR, SEARCH }

@Composable
fun ScanScreen(
    viewModel: MainViewModel,
    onOpenProductDetail: () -> Unit,
) {
    val context = LocalContext.current
    val lifecycleOwner = LocalLifecycleOwner.current
    val searchResults by viewModel.searchResults.collectAsState()
    val searchStatus by viewModel.searchStatus.collectAsState()
    val ocrParsed by viewModel.ocrParsed.collectAsState()

    var mode by remember { mutableStateOf(ScanMode.BARCODE) }
    var manualBarcode by remember { mutableStateOf("") }
    var searchQuery by remember { mutableStateOf("") }
    var cameraEnabled by remember { mutableStateOf(false) }
    var torchOn by remember { mutableStateOf(false) }
    var zoomRatio by remember { mutableFloatStateOf(0f) }
    var cameraRef by remember { mutableStateOf<Camera?>(null) }
    var scannerMessage by remember { mutableStateOf<String?>(null) }

    // Editable OCR fields
    var ocrProductName by remember { mutableStateOf("") }
    var ocrIngredients by remember { mutableStateOf("") }
    var ocrKcal by remember { mutableStateOf("") }
    var ocrSatFat by remember { mutableStateOf("") }
    var ocrSugars by remember { mutableStateOf("") }
    var ocrSalt by remember { mutableStateOf("") }
    var ocrProtein by remember { mutableStateOf("") }
    var ocrFiber by remember { mutableStateOf("") }

    var hasCameraPermission by remember {
        mutableStateOf(
            ContextCompat.checkSelfPermission(context, Manifest.permission.CAMERA) ==
                PackageManager.PERMISSION_GRANTED,
        )
    }

    val permissionLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.RequestPermission(),
    ) { granted ->
        hasCameraPermission = granted
        if (granted) {
            cameraEnabled = true
            scannerMessage = null
        } else {
            scannerMessage = "Camera permission denied. You can still type a barcode or pick a gallery photo."
        }
    }

    val photoPickerLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.PickVisualMedia(),
    ) { uri: Uri? ->
        if (uri == null) return@rememberLauncherForActivityResult
        runCatching {
            val image = InputImage.fromFilePath(context, uri)
            if (mode == ScanMode.OCR) {
                scannerMessage = "Running on-device ML Kit text recognition…"
                val recognizer = TextRecognition.getClient(TextRecognizerOptions.DEFAULT_OPTIONS)
                recognizer.process(image)
                    .addOnSuccessListener { visionText ->
                        val text = visionText.text
                        if (text.isBlank()) {
                            scannerMessage = "No readable text detected in that photo."
                        } else {
                            viewModel.parseOcrText(text)
                            val parsed = viewModel.repo.engine.parseIngredientLabelText(text)
                            ocrIngredients = parsed.cleanedIngredientsText
                            ocrKcal = parsed.extractedNutritionPer100g.energyKcal?.toString() ?: ""
                            ocrSatFat = parsed.extractedNutritionPer100g.saturatedFatG?.toString() ?: ""
                            ocrSugars = parsed.extractedNutritionPer100g.sugarsG?.toString() ?: ""
                            ocrSalt = parsed.extractedNutritionPer100g.saltG?.toString() ?: ""
                            ocrProtein = parsed.extractedNutritionPer100g.proteinsG?.toString() ?: ""
                            ocrFiber = parsed.extractedNutritionPer100g.fiberG?.toString() ?: ""
                            scannerMessage = "OCR extracted. Please review and correct before analysing."
                        }
                    }
                    .addOnFailureListener { e ->
                        scannerMessage = "OCR error: ${e.message}"
                    }
            } else {
                scannerMessage = "Scanning photo for barcode…"
                val scanner = BarcodeScanning.getClient()
                scanner.process(image)
                    .addOnSuccessListener { barcodes ->
                        val code = barcodes.firstOrNull { !it.rawValue.isNullOrBlank() }?.rawValue
                        if (code != null) {
                            manualBarcode = code
                            scannerMessage = "Detected barcode $code"
                            viewModel.lookupBarcode(code, onReady = onOpenProductDetail)
                        } else {
                            scannerMessage = "No barcode found in that image."
                        }
                    }
                    .addOnFailureListener { e ->
                        scannerMessage = "Image barcode scan error: ${e.message}"
                    }
            }
        }.onFailure {
            scannerMessage = "Could not open image: ${it.message}"
        }
    }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        Text(
            text = "FoodScope Scanner",
            style = MaterialTheme.typography.headlineSmall,
            fontWeight = FontWeight.Bold,
        )
        Text(
            text = "Evidence-based UK/EU nutrition, NOVA processing, FSA/EFSA additives & 14 allergens. Local-first & ad-free.",
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            FilterChip(
                selected = mode == ScanMode.BARCODE,
                onClick = { mode = ScanMode.BARCODE },
                label = { Text("Barcode") },
                leadingIcon = { Icon(Icons.Default.QrCodeScanner, contentDescription = null) },
            )
            FilterChip(
                selected = mode == ScanMode.OCR,
                onClick = {
                    mode = ScanMode.OCR
                    cameraEnabled = false
                },
                label = { Text("Label OCR") },
                leadingIcon = { Icon(Icons.Default.TextSnippet, contentDescription = null) },
            )
            FilterChip(
                selected = mode == ScanMode.SEARCH,
                onClick = {
                    mode = ScanMode.SEARCH
                    cameraEnabled = false
                },
                label = { Text("Search") },
                leadingIcon = { Icon(Icons.Default.Search, contentDescription = null) },
            )
        }

        if (scannerMessage != null) {
            Card(
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceVariant),
                border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline),
            ) {
                Text(
                    text = scannerMessage!!,
                    modifier = Modifier.padding(12.dp),
                    style = MaterialTheme.typography.bodySmall,
                )
            }
        }

        when (mode) {
            ScanMode.BARCODE -> {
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
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                        ) {
                            Button(
                                onClick = {
                                    if (cameraEnabled) {
                                        cameraEnabled = false
                                    } else if (hasCameraPermission) {
                                        cameraEnabled = true
                                    } else {
                                        permissionLauncher.launch(Manifest.permission.CAMERA)
                                    }
                                },
                                modifier = Modifier.weight(1f),
                            ) {
                                Icon(Icons.Default.CameraAlt, contentDescription = null)
                                Spacer(Modifier.padding(4.dp))
                                Text(if (cameraEnabled) "Stop Camera" else "Live Camera")
                            }

                            OutlinedButton(
                                onClick = {
                                    photoPickerLauncher.launch(
                                        PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly),
                                    )
                                },
                            ) {
                                Icon(Icons.Default.PhotoLibrary, contentDescription = null)
                                Spacer(Modifier.padding(4.dp))
                                Text("Photo")
                            }
                        }

                        if (cameraEnabled && hasCameraPermission) {
                            CameraBarcodePreview(
                                onTorchToggle = {
                                    torchOn = !torchOn
                                    cameraRef?.cameraControl?.enableTorch(torchOn)
                                },
                                torchOn = torchOn,
                                zoomRatio = zoomRatio,
                                onZoomChange = { value ->
                                    zoomRatio = value
                                    cameraRef?.cameraControl?.setLinearZoom(value)
                                },
                                onCameraBound = { camera -> cameraRef = camera },
                                onBarcodeDetected = { detectedCode ->
                                    cameraEnabled = false
                                    manualBarcode = detectedCode
                                    scannerMessage = "Scanned $detectedCode"
                                    viewModel.lookupBarcode(detectedCode, onReady = onOpenProductDetail)
                                },
                            )
                        }

                        OutlinedTextField(
                            value = manualBarcode,
                            onValueChange = { manualBarcode = it },
                            label = { Text("Enter EAN-13, EAN-8, UPC-A or UPC-E") },
                            placeholder = { Text("e.g. 3017620422003") },
                            singleLine = true,
                            keyboardOptions = KeyboardOptions(
                                keyboardType = KeyboardType.Number,
                                imeAction = ImeAction.Search,
                            ),
                            keyboardActions = KeyboardActions(
                                onSearch = {
                                    viewModel.lookupBarcode(manualBarcode, onReady = onOpenProductDetail)
                                },
                            ),
                            modifier = Modifier.fillMaxWidth(),
                        )

                        Button(
                            onClick = {
                                viewModel.lookupBarcode(manualBarcode, onReady = onOpenProductDetail)
                            },
                            modifier = Modifier.fillMaxWidth(),
                        ) {
                            Text("Analyse Barcode")
                        }
                    }
                }
            }

            ScanMode.OCR -> {
                Card(
                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                    border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline),
                ) {
                    Column(
                        modifier = Modifier.padding(14.dp),
                        verticalArrangement = Arrangement.spacedBy(10.dp),
                    ) {
                        Text(
                            text = "On-Device Label OCR (ML Kit)",
                            style = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.SemiBold,
                        )
                        Text(
                            text = "Pick a photo of an ingredients & nutrition label, or paste/edit text below. Text never leaves your device.",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                        OutlinedButton(
                            onClick = {
                                photoPickerLauncher.launch(
                                    PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly),
                                )
                            },
                            modifier = Modifier.fillMaxWidth(),
                        ) {
                            Icon(Icons.Default.PhotoLibrary, contentDescription = null)
                            Spacer(Modifier.padding(4.dp))
                            Text("Scan Label Photo with ML Kit OCR")
                        }

                        if (ocrParsed != null) {
                            Text(
                                text = "Detected E-numbers: ${ocrParsed!!.detectedENumbers.ifEmpty { listOf("None") }.joinToString(", ")}",
                                style = MaterialTheme.typography.labelMedium,
                                color = MaterialTheme.colorScheme.primary,
                            )
                        }

                        OutlinedTextField(
                            value = ocrProductName,
                            onValueChange = { ocrProductName = it },
                            label = { Text("Product name (optional)") },
                            singleLine = true,
                            modifier = Modifier.fillMaxWidth(),
                        )
                        OutlinedTextField(
                            value = ocrIngredients,
                            onValueChange = { ocrIngredients = it },
                            label = { Text("Ingredients list (editable)") },
                            minLines = 3,
                            modifier = Modifier.fillMaxWidth(),
                        )
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            OutlinedTextField(
                                value = ocrKcal,
                                onValueChange = { ocrKcal = it },
                                label = { Text("kcal/100g") },
                                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                                modifier = Modifier.weight(1f),
                            )
                            OutlinedTextField(
                                value = ocrSatFat,
                                onValueChange = { ocrSatFat = it },
                                label = { Text("Sat fat g") },
                                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                                modifier = Modifier.weight(1f),
                            )
                            OutlinedTextField(
                                value = ocrSugars,
                                onValueChange = { ocrSugars = it },
                                label = { Text("Sugars g") },
                                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                                modifier = Modifier.weight(1f),
                            )
                        }
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            OutlinedTextField(
                                value = ocrSalt,
                                onValueChange = { ocrSalt = it },
                                label = { Text("Salt g") },
                                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                                modifier = Modifier.weight(1f),
                            )
                            OutlinedTextField(
                                value = ocrProtein,
                                onValueChange = { ocrProtein = it },
                                label = { Text("Protein g") },
                                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                                modifier = Modifier.weight(1f),
                            )
                            OutlinedTextField(
                                value = ocrFiber,
                                onValueChange = { ocrFiber = it },
                                label = { Text("Fibre g") },
                                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Decimal),
                                modifier = Modifier.weight(1f),
                            )
                        }

                        Button(
                            onClick = {
                                val kcal = ocrKcal.toDoubleOrNull()
                                val nutriments = NutrimentValuesPer100g(
                                    energyKcal = kcal,
                                    energyKj = kcal?.let { it * 4.184 },
                                    saturatedFatG = ocrSatFat.toDoubleOrNull(),
                                    sugarsG = ocrSugars.toDoubleOrNull(),
                                    saltG = ocrSalt.toDoubleOrNull(),
                                    proteinsG = ocrProtein.toDoubleOrNull(),
                                    fiberG = ocrFiber.toDoubleOrNull(),
                                )
                                viewModel.evaluateManualOcr(
                                    productName = ocrProductName,
                                    ingredientsText = ocrIngredients,
                                    nutriments = nutriments,
                                    onReady = onOpenProductDetail,
                                )
                            },
                            modifier = Modifier.fillMaxWidth(),
                        ) {
                            Text("Evaluate Label Locally")
                        }
                    }
                }
            }

            ScanMode.SEARCH -> {
                Card(
                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                    border = BorderStroke(1.dp, MaterialTheme.colorScheme.outline),
                ) {
                    Column(
                        modifier = Modifier.padding(14.dp),
                        verticalArrangement = Arrangement.spacedBy(10.dp),
                    ) {
                        OutlinedTextField(
                            value = searchQuery,
                            onValueChange = { searchQuery = it },
                            label = { Text("Search UK & international products") },
                            placeholder = { Text("e.g. oat milk, porridge oats") },
                            singleLine = true,
                            keyboardOptions = KeyboardOptions(imeAction = ImeAction.Search),
                            keyboardActions = KeyboardActions(onSearch = { viewModel.searchProducts(searchQuery) }),
                            modifier = Modifier.fillMaxWidth(),
                        )
                        Button(
                            onClick = { viewModel.searchProducts(searchQuery) },
                            modifier = Modifier.fillMaxWidth(),
                        ) {
                            Text("Search Open Food Facts")
                        }
                        if (searchStatus != null) {
                            Text(
                                text = searchStatus!!,
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                        }
                        for (item in searchResults) {
                            Card(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clickable {
                                        viewModel.lookupBarcode(item.barcode, onReady = onOpenProductDetail)
                                    },
                                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceVariant),
                            ) {
                                Column(modifier = Modifier.padding(12.dp)) {
                                    Text(
                                        text = item.productName ?: "Unnamed Product (${item.barcode})",
                                        fontWeight = FontWeight.SemiBold,
                                    )
                                    Text(
                                        text = "${item.brand ?: "Unknown brand"} · ${item.barcode}",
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
    }
}

@OptIn(ExperimentalGetImage::class)
@Composable
private fun CameraBarcodePreview(
    torchOn: Boolean,
    zoomRatio: Float,
    onTorchToggle: () -> Unit,
    onZoomChange: (Float) -> Unit,
    onCameraBound: (Camera) -> Unit,
    onBarcodeDetected: (String) -> Unit,
) {
    val context = LocalContext.current
    val lifecycleOwner = LocalLifecycleOwner.current
    val previewView = remember { PreviewView(context) }
    val executor = remember { Executors.newSingleThreadExecutor() }
    val scanner = remember { BarcodeScanning.getClient() }
    var alreadyDetected by remember { mutableStateOf(false) }

    DisposableEffect(Unit) {
        val cameraProviderFuture = ProcessCameraProvider.getInstance(context)
        val listener = Runnable {
            runCatching {
                val cameraProvider = cameraProviderFuture.get()
                val preview = Preview.Builder().build().also {
                    it.setSurfaceProvider(previewView.surfaceProvider)
                }
                val analysis = ImageAnalysis.Builder()
                    .setBackpressureStrategy(ImageAnalysis.STRATEGY_KEEP_ONLY_LATEST)
                    .build()

                analysis.setAnalyzer(executor) { imageProxy ->
                    val mediaImage = imageProxy.image
                    if (mediaImage != null && !alreadyDetected) {
                        val inputImage = InputImage.fromMediaImage(
                            mediaImage,
                            imageProxy.imageInfo.rotationDegrees,
                        )
                        scanner.process(inputImage)
                            .addOnSuccessListener { barcodes ->
                                val first = barcodes.firstOrNull { !it.rawValue.isNullOrBlank() }?.rawValue
                                if (first != null && !alreadyDetected) {
                                    alreadyDetected = true
                                    onBarcodeDetected(first)
                                }
                            }
                            .addOnCompleteListener {
                                imageProxy.close()
                            }
                    } else {
                        imageProxy.close()
                    }
                }

                cameraProvider.unbindAll()
                val camera = cameraProvider.bindToLifecycle(
                    lifecycleOwner,
                    CameraSelector.DEFAULT_BACK_CAMERA,
                    preview,
                    analysis,
                )
                onCameraBound(camera)
            }.onFailure { err ->
                Log.e("FoodScopeCamera", "Camera binding failed", err)
            }
        }
        cameraProviderFuture.addListener(listener, ContextCompat.getMainExecutor(context))

        onDispose {
            runCatching {
                ProcessCameraProvider.getInstance(context).get().unbindAll()
            }
            executor.shutdown()
        }
    }

    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .height(240.dp)
                .clip(RoundedCornerShape(14.dp)),
        ) {
            AndroidView(
                factory = { previewView },
                modifier = Modifier.fillMaxSize(),
            )
            IconButton(
                onClick = onTorchToggle,
                modifier = Modifier
                    .align(Alignment.TopEnd)
                    .padding(8.dp)
                    .semantics { contentDescription = "Toggle flashlight torch" },
            ) {
                Icon(
                    imageVector = if (torchOn) Icons.Default.FlashlightOn else Icons.Default.FlashlightOff,
                    contentDescription = if (torchOn) "Torch on" else "Torch off",
                    tint = MaterialTheme.colorScheme.primary,
                )
            }
        }
        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            Text("Zoom", style = MaterialTheme.typography.labelSmall)
            Slider(
                value = zoomRatio,
                onValueChange = onZoomChange,
                valueRange = 0f..1f,
                modifier = Modifier.weight(1f),
            )
        }
    }
}
