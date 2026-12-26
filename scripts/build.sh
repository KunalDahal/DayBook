#!/bin/sh
# Builds a signed APK into build/Daybook.apk.
# Needs: JDK 17, aapt, dalvik-exchange, zipalign, apksigner, android.jar
#   (Debian/Ubuntu: sudo apt install openjdk-17-jdk-headless aapt dalvik-exchange zipalign apksigner android-sdk-platform-23)
# Usage: KEYSTORE=/path/outside/repo/daybook.keystore KEYPASS=yourpassword sh scripts/build.sh
set -eu
cd "$(dirname "$0")/.."
: "${KEYSTORE:?Set KEYSTORE to your signing key (see README)}"
: "${KEYPASS:?Set KEYPASS to the keystore password}"
[ -f "$KEYSTORE" ] || { echo "Keystore not found: $KEYSTORE"; exit 1; }
export KEYPASS
JAR=${ANDROID_JAR:-/usr/lib/android-sdk/platforms/android-23/android.jar}
SRC=app/src/main
rm -rf build && mkdir -p build/classes
javac -nowarn -source 8 -target 8 -bootclasspath "$JAR" -d build/classes "$SRC"/java/app/daybook/*.java
dalvik-exchange --dex --min-sdk-version=26 --output=build/classes.dex build/classes
aapt package -f -M "$SRC/AndroidManifest.xml" -S "$SRC/res" -A "$SRC/assets" -I "$JAR" -F build/unsigned.apk
(cd build && aapt add unsigned.apk classes.dex >/dev/null)
zipalign -f 4 build/unsigned.apk build/aligned.apk
apksigner sign --ks "$KEYSTORE" --ks-pass env:KEYPASS --out build/Daybook.apk build/aligned.apk
apksigner verify build/Daybook.apk
echo "Built build/Daybook.apk"
