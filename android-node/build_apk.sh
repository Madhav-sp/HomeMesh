#!/usr/bin/env bash
set -euo pipefail

ANDROID_HOME="${ANDROID_HOME:-/opt/android-sdk}"
PLATFORM_JAR="$ANDROID_HOME/platforms/android-34/android.jar"
BUILD_TOOLS="$ANDROID_HOME/build-tools/34.0.0"
OUT_APK="${1:-/out/homemesh-node.apk}"

mkdir -p build/src_gen build/classes build/dex "$(dirname "$OUT_APK")"

"$BUILD_TOOLS/aapt2" compile --dir res -o build/compiled_res.zip

"$BUILD_TOOLS/aapt2" link \
  -o build/base.apk \
  -I "$PLATFORM_JAR" \
  --manifest AndroidManifest.xml \
  --java build/src_gen \
  build/compiled_res.zip

javac -source 1.8 -target 1.8 \
  -classpath "$PLATFORM_JAR" \
  -d build/classes \
  $(find src build/src_gen -name "*.java")

"$BUILD_TOOLS/d8" \
  --lib "$PLATFORM_JAR" \
  --min-api 24 \
  --output build/dex \
  $(find build/classes -name "*.class")

(cd build/dex && zip -uj ../base.apk classes.dex)

"$BUILD_TOOLS/zipalign" -f -p 4 build/base.apk build/aligned.apk

if [ ! -f build/debug.keystore ]; then
  keytool -genkeypair -v \
    -keystore build/debug.keystore \
    -storepass homemesh \
    -alias homemesh \
    -keypass homemesh \
    -keyalg RSA \
    -keysize 2048 \
    -validity 10000 \
    -dname "CN=HomeMesh, OU=Demo, O=HomeMesh, L=Local, S=Local, C=US"
fi

"$BUILD_TOOLS/apksigner" sign \
  --ks build/debug.keystore \
  --ks-pass pass:homemesh \
  --key-pass pass:homemesh \
  --ks-key-alias homemesh \
  --out "$OUT_APK" \
  build/aligned.apk

"$BUILD_TOOLS/apksigner" verify "$OUT_APK"
ls -lh "$OUT_APK"
