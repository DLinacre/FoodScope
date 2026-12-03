#!/usr/bin/env bash
set -euo pipefail

OUT_FILE="${1:-$HOME/.foodscope/foodscope-release.jks}"
ALIAS="${2:-foodscope-release}"
mkdir -p "$(dirname "$OUT_FILE")"

if [ -f "$OUT_FILE" ]; then
  echo "Keystore already exists at $OUT_FILE. Refusing to overwrite." >&2
  exit 1
fi

keytool -genkeypair -v \
  -keystore "$OUT_FILE" \
  -storetype PKCS12 \
  -alias "$ALIAS" \
  -keyalg RSA \
  -keysize 4096 \
  -validity 10000 \
  -dname "CN=LIN4CRE FoodScope, O=LIN4CRE, C=GB"

echo "SHA-256 fingerprint:"
keytool -list -v -keystore "$OUT_FILE" -alias "$ALIAS" | grep -i "SHA256:"

echo "Back up $OUT_FILE safely and store base64 in GitHub Secret FOODSCOPE_KEYSTORE_BASE64."
