#!/bin/bash
# Builds a signed APK from the web build. Run from the repo root after: npm run build:apk
# Needs: Android SDK build-tools 34 + platforms/android-34, JDK 17, and a keystore you create yourself.
# Set these variables first:
#   ANDROID_SDK=/path/to/sdk  JDK=/path/to/jdk17  KEYSTORE=/path/to/my.keystore
#   KS_ALIAS=island  KS_PASS=your-password
set -e
: "${ANDROID_SDK:?}" "${JDK:?}" "${KEYSTORE:?}" "${KS_ALIAS:?}" "${KS_PASS:?}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
APP="$ROOT/android"; BUILD="$ROOT/android-build"
BT="$ANDROID_SDK/build-tools/34.0.0"; JAR="$ANDROID_SDK/platforms/android-34/android.jar"
VERSION_CODE="${VERSION_CODE:-39}"; VERSION_NAME="${VERSION_NAME:-3.22}"
rm -rf "$BUILD" && mkdir -p "$BUILD/assets/www" "$BUILD/compiled" "$BUILD/gen" "$BUILD/classes" "$BUILD/dex"
cp "$APP/apk-index.html" "$BUILD/assets/www/index.html"
cp "$ROOT/dist-apk/app.js" "$ROOT/dist-apk/app.css" "$BUILD/assets/www/"
cd "$APP"
"$BT/aapt2" compile --dir res -o "$BUILD/compiled/res.zip"
"$BT/aapt2" link -o "$BUILD/base.apk" -I "$JAR" --manifest AndroidManifest.xml --java "$BUILD/gen" --min-sdk-version 23 --target-sdk-version 34 --version-code "$VERSION_CODE" --version-name "$VERSION_NAME" "$BUILD/compiled/res.zip"
"$JDK/bin/javac" -encoding UTF-8 -source 8 -target 8 -classpath "$JAR" -d "$BUILD/classes" $(find java "$BUILD/gen" -name '*.java')
"$BT/d8" --min-api 23 --lib "$JAR" --output "$BUILD/dex" $(find "$BUILD/classes" -name '*.class')
cp "$BUILD/base.apk" "$BUILD/unsigned.apk"
zip -q -j "$BUILD/unsigned.apk" "$BUILD/dex/classes.dex"
(cd "$BUILD" && zip -q -r unsigned.apk assets)
"$BT/zipalign" -f 4 "$BUILD/unsigned.apk" "$BUILD/aligned.apk"
"$BT/apksigner" sign --ks "$KEYSTORE" --ks-pass "pass:$KS_PASS" --key-pass "pass:$KS_PASS" --ks-key-alias "$KS_ALIAS" --out "$ROOT/island.apk" "$BUILD/aligned.apk"
"$BT/apksigner" verify "$ROOT/island.apk" && echo "OK: $ROOT/island.apk"
