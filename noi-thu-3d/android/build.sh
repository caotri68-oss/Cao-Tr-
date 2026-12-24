#!/usr/bin/env bash
# Build APK Nối Thú 3D không cần Gradle.
# Cần: JDK 17+, Android SDK (platforms;android-34, build-tools;34.0.0).
# Chạy:  ANDROID_HOME=/duong/dan/sdk ./build.sh
# Chìa khoá ký: ky-app/noithu3d.jks + ky-app/mat-khau.txt (KHÔNG đưa lên GitHub).
set -euo pipefail
cd "$(dirname "$0")"
SDK="${ANDROID_HOME:-/opt/android-sdk}"
BT="$SDK/build-tools/34.0.0"
JAR="$SDK/platforms/android-34/android.jar"
VER=$(sed -n 's/.*android:versionName="\([^"]*\)".*/\1/p' AndroidManifest.xml)
OUT=build; rm -rf "$OUT"; mkdir -p "$OUT/classes" "$OUT/apk/assets/www" "$OUT/res"

# 1. Chép game vào assets/www (chỉ file cần chạy)
cp ../index.html "$OUT/apk/assets/www/"
mkdir -p "$OUT/apk/assets/www/js" "$OUT/apk/assets/www/assets/fonts" "$OUT/apk/assets/www/assets/ui"
cp ../js/*.js ../js/THREE-LICENSE.txt "$OUT/apk/assets/www/js/"
cp ../assets/animals.webp "$OUT/apk/assets/www/assets/"
cp ../assets/fonts/* "$OUT/apk/assets/www/assets/fonts/"
cp ../assets/ui/*.webp "$OUT/apk/assets/www/assets/ui/"

# 2. Biên dịch tài nguyên Android
"$BT/aapt2" compile --dir res -o "$OUT/res.zip"
"$BT/aapt2" link -o "$OUT/base.apk" -I "$JAR" --manifest AndroidManifest.xml \
  --java "$OUT/gen" -A "$OUT/apk/assets" "$OUT/res.zip" --auto-add-overlay

# 3. Biên dịch Java → dex
javac -nowarn --release 11 -cp "$JAR" -d "$OUT/classes" $(find src "$OUT/gen" -name '*.java') 2>&1 | grep -v "^warning\|^Note" || true
"$BT/d8" --release --min-api 24 --lib "$JAR" --output "$OUT" $(find "$OUT/classes" -name '*.class')
(cd "$OUT" && zip -q -j base.apk classes.dex)

# 4. Căn chỉnh + ký
"$BT/zipalign" -f -p 4 "$OUT/base.apk" "$OUT/aligned.apk"
PASS=$(cat ky-app/mat-khau.txt | head -1)
"$BT/apksigner" sign --ks ky-app/noithu3d.jks --ks-key-alias noithu3d \
  --ks-pass "pass:$PASS" --key-pass "pass:$PASS" --out "../dist/noi-thu-3d-$VER.apk" "$OUT/aligned.apk"
rm -f "../dist/noi-thu-3d-$VER.apk.idsig"
echo "Xong: dist/noi-thu-3d-$VER.apk ($(du -h ../dist/noi-thu-3d-$VER.apk | cut -f1))"
