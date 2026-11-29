#!/usr/bin/env bash
set -euo pipefail

KEYSTORE="$HOME/Dev/backrooms/backrooms-upload.keystore"
REPO_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$REPO_DIR"

PASS_FILE="$HOME/Dev/backrooms/backrooms-upload.password"

if [ ! -f "$PASS_FILE" ]; then
  [ -f "$KEYSTORE" ] && { echo "Existe $KEYSTORE sem $PASS_FILE. Resolva antes."; exit 1; }
  (umask 077 && openssl rand -base64 32 | tr -d '/+=\n' > "$PASS_FILE")
  echo "Senha forte gerada em $PASS_FILE (só você pode ler)."
fi
KEY_PASS="$(cat "$PASS_FILE")"
export KEY_PASS

if [ -f "$KEYSTORE" ]; then
  echo "Chave já existe em $KEYSTORE, vou reaproveitar."
else
  docker run --rm --user "$(id -u)" -e KEY_PASS -v "$(dirname "$KEYSTORE")":/k eclipse-temurin:17-jdk \
    keytool -genkeypair -keystore "/k/$(basename "$KEYSTORE")" -alias upload \
    -keyalg RSA -keysize 2048 -validity 10000 \
    -dname 'CN=Backrooms, C=BR' -storepass:env KEY_PASS -keypass:env KEY_PASS
  echo "Chave criada em $KEYSTORE. Guarde ela e a senha num lugar seguro."
fi

base64 -w0 "$KEYSTORE" | gh secret set ANDROID_KEYSTORE_BASE64
printf '%s' "$KEY_PASS" | gh secret set ANDROID_KEYSTORE_PASSWORD
printf '%s' "$KEY_PASS" | gh secret set ANDROID_KEY_PASSWORD
echo 'Secrets enviados ao GitHub.'

docker run --rm -e KEY_PASS -v "$(dirname "$KEYSTORE")":/k eclipse-temurin:17-jdk \
  keytool -list -v -keystore "/k/$(basename "$KEYSTORE")" -alias upload -storepass:env KEY_PASS |
  grep 'SHA256:'

gh workflow run android
echo 'Build do Android iniciado. Acompanhe com: gh run watch'
