#!/usr/bin/env bash
# Requer Node, JDK, aapt, zipalign, apksigner e d8 (ou dalvik-exchange). Defina ANDROID_JAR se necessário.
set -euo pipefail
cd "$(dirname "$0")/.."
ANDROID_JAR="${ANDROID_JAR:-/usr/lib/android-sdk/platforms/android-23/android.jar}"
node tools/build-web.js
rm -rf build && mkdir -p build/classes build/dex
javac -nowarn -source 8 -target 8 -bootclasspath "$ANDROID_JAR" -d build/classes android/src/br/ratinhos/Main.java
if command -v d8 >/dev/null; then d8 --min-api 23 --lib "$ANDROID_JAR" --output build/dex $(find build/classes -name '*.class')
else dalvik-exchange --dex --output=build/dex/classes.dex build/classes; fi
aapt package -f -M android/AndroidManifest.xml -I "$ANDROID_JAR" -A dist -S android/res -F build/unsigned.apk
(cd build/dex && aapt add ../unsigned.apk classes.dex >/dev/null)
zipalign -f 4 build/unsigned.apk build/aligned.apk
apksigner sign --ks android/keystore/ratinhos.jks --ks-pass pass:ratinhos --out dist/its-rats-two.apk build/aligned.apk
apksigner verify dist/its-rats-two.apk && echo "APK pronto: dist/its-rats-two.apk"
