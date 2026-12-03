$ErrorActionPreference = "Stop"
param(
    [string]$OutFile = "$env:USERPROFILE\.foodscope\foodscope-release.jks",
    [string]$Alias = "foodscope-release"
)

$Dir = Split-Path -Parent $OutFile
if (-not (Test-Path $Dir)) {
    New-Item -ItemType Directory -Path $Dir -Force | Out-Null
}

if (Test-Path $OutFile) {
    Write-Error "Keystore already exists at $OutFile. Refusing to overwrite an existing signing key!"
    exit 1
}

Write-Host "Generating permanent FoodScope Android release keystore at $OutFile ..." -ForegroundColor Cyan
keytool -genkeypair -v `
    -keystore $OutFile `
    -storetype PKCS12 `
    -alias $Alias `
    -keyalg RSA `
    -keysize 4096 `
    -validity 10000 `
    -dname "CN=LIN4CRE FoodScope, O=LIN4CRE, C=GB"

Write-Host "`nCertificate SHA-256 Fingerprint (save for reference):" -ForegroundColor Green
keytool -list -v -keystore $OutFile -alias $Alias | Select-String "SHA256:"

$Bytes = [System.IO.File]::ReadAllBytes($OutFile)
$B64File = "$OutFile.base64.txt"
[System.IO.File]::WriteAllText($B64File, [Convert]::ToBase64String($Bytes))

Write-Host "`nNext Steps (NEVER commit $OutFile or $B64File to Git!):" -ForegroundColor Yellow
Write-Host "1. Back up $OutFile to a secure offline password manager / encrypted drive."
Write-Host "2. Add these 4 secrets to https://github.com/DLinacre/FoodScope/settings/secrets/actions :"
Write-Host "   - FOODSCOPE_KEYSTORE_BASE64  (contents of $B64File)"
Write-Host "   - FOODSCOPE_KEYSTORE_PASSWORD"
Write-Host "   - FOODSCOPE_KEY_ALIAS        ($Alias)"
Write-Host "   - FOODSCOPE_KEY_PASSWORD"
Write-Host "3. Delete $B64File once uploaded to GitHub Secrets."
