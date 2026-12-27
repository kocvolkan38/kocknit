#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ANDROID_DIR="$ROOT_DIR/android"
ASSETS_DIR="$ANDROID_DIR/app/src/main/assets/public"

echo "[1/4] Syncing web assets from public/ -> android assets..."
rm -rf "$ASSETS_DIR"
mkdir -p "$ASSETS_DIR"
cp "$ROOT_DIR/public/index.html" "$ASSETS_DIR/"
cp "$ROOT_DIR/public/kocknit.svg" "$ASSETS_DIR/"
cp -r "$ROOT_DIR/public/css" "$ASSETS_DIR/"
cp -r "$ROOT_DIR/public/js" "$ASSETS_DIR/"

echo "[2/4] Ensuring release signing keystore..."
if [ ! -f "$ANDROID_DIR/kocknit-release.jks" ]; then
  docker run --rm -u "$(id -u):$(id -g)" \
    -v "$ANDROID_DIR:/work" \
    android-sdk-17:34 \
    keytool -genkeypair -v \
      -keystore /work/kocknit-release.jks \
      -storepass kocknit_studio_key \
      -keypass kocknit_studio_key \
      -alias kocknit \
      -keyalg RSA \
      -keysize 2048 \
      -validity 10000 \
      -dname "CN=KocKnit, OU=Studio, O=Koc, L=Istanbul, C=TR"
fi

echo "[3/4] Building signed Release APK with Gradle 8.7 (Android SDK 34)..."
mkdir -p "$ANDROID_DIR/.gradle-cache"
docker run --rm \
  -v "$ANDROID_DIR:/project" \
  -v "$ANDROID_DIR/.gradle-cache:/root/.gradle" \
  -w /project \
  android-sdk-17:34 \
  bash -c '
    set -euo pipefail
    GRADLE_VER="8.7"
    GRADLE_HOME="/root/.gradle/local-dist/gradle-${GRADLE_VER}"
    if [ ! -x "${GRADLE_HOME}/bin/gradle" ]; then
      mkdir -p /root/.gradle/local-dist
      curl -fsSL "https://services.gradle.org/distributions/gradle-${GRADLE_VER}-bin.zip" -o /tmp/gradle.zip
      unzip -q /tmp/gradle.zip -d /root/.gradle/local-dist
      rm -f /tmp/gradle.zip
    fi
    "${GRADLE_HOME}/bin/gradle" --no-daemon assembleRelease
    chown -R '"$(id -u):$(id -g)"' /project/app/build /project/.gradle 2>/dev/null || true
  '

echo "[4/4] Copying KocKnit.apk to project folder..."
cp "$ANDROID_DIR/app/build/outputs/apk/release/app-release.apk" "$ROOT_DIR/KocKnit.apk"
ls -lh "$ROOT_DIR/KocKnit.apk"
echo "DONE: $ROOT_DIR/KocKnit.apk"
