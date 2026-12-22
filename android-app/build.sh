#!/usr/bin/env bash
# Build APK không cần Gradle/Android Studio.
# Cần: aapt, dalvik-exchange (dx), zipalign, apksigner, javac, keytool
#   apt-get install -y aapt dalvik-exchange zipalign apksigner libandroid-23-java
set -euo pipefail
cd "$(dirname "$0")"

ANDROID_JAR=/usr/lib/android-sdk/platforms/android-23/android.jar
OUT=out # bị .gitignore: APK có ảnh của cửa hàng, không đưa lên repo công khai
BUILD=build
APK_NAME=TaoDonHangNhanh.apk
# Số bản lấy từ APP_VER trong index.html để luôn trùng nhau
VERSION_CODE=$(sed -n 's/.*APP_VER = \([0-9]*\).*/\1/p' ../order-app/index.html)
VERSION_NAME=$VERSION_CODE

rm -rf "$BUILD" && mkdir -p "$BUILD/classes" "$BUILD/assets/www" "$OUT"

# 1) Nhúng trang web vào assets
cp ../order-app/{index.html,catalog.js,display.js,logic.js} "$BUILD/assets/www/"
if [ -d ../order-app/img ]; then
  cp -r ../order-app/img "$BUILD/assets/www/"
else
  echo "CẢNH BÁO: không có order-app/img, APK sẽ chỉ có ô màu (xem order-app/tools/make-images.py)"
fi

# 2) Biên dịch Java (bytecode Java 8 để dx đọc được) rồi chuyển sang dex
javac --release 8 -Xlint:-options -cp "$ANDROID_JAR" -d "$BUILD/classes" src/com/caotri/donhang/*.java
dalvik-exchange --dex --min-sdk-version=21 --output="$BUILD/classes.dex" "$BUILD/classes"

# 3) Đóng gói manifest + resources + assets
aapt package -f \
  -M AndroidManifest.xml -S res -A "$BUILD/assets" -I "$ANDROID_JAR" \
  --min-sdk-version 21 --target-sdk-version 34 \
  --version-code "$VERSION_CODE" --version-name "$VERSION_NAME" \
  -0 arsc -F "$BUILD/unsigned.apk"
(cd "$BUILD" && aapt add unsigned.apk classes.dex >/dev/null)

# 4) Căn chỉnh và ký (debug keystore dùng chung để các bản sau cài đè lên được)
if [ ! -f debug.keystore ]; then
  keytool -genkeypair -keystore debug.keystore -storepass android -keypass android \
    -alias androiddebugkey -keyalg RSA -keysize 2048 -validity 10000 \
    -dname "CN=Android Debug,O=Android,C=US" >/dev/null 2>&1
fi
zipalign -f -p 4 "$BUILD/unsigned.apk" "$BUILD/aligned.apk"
apksigner sign --v4-signing-enabled false --ks debug.keystore --ks-pass pass:android --key-pass pass:android \
  --ks-key-alias androiddebugkey --out "$OUT/$APK_NAME" "$BUILD/aligned.apk"

apksigner verify --verbose "$OUT/$APK_NAME" | head -6
ls -la "$OUT/$APK_NAME"
