#!/usr/bin/env bash
# Build HomeMind Family:
#   muse/muse.apk                       bản family (máy Robert, cài đè v1–v3)
#   muse/store/homemind-family.aab      bản store để tải lên Google Play
#   muse/store/homemind-family.apk      bản store dạng APK (thử trước khi đăng)
# Cần: ANDROID_SDK (platforms;android-34, build-tools;35.0.0), Gradle 8.9+, JDK 17+, KEYSTORE + KS_PASS (KHÔNG để trong repo)
set -euo pipefail
cd "$(dirname "$0")"
SDK="${ANDROID_SDK:?đặt ANDROID_SDK}"; BT="$SDK/build-tools/35.0.0"
KEYSTORE="${KEYSTORE:?đặt KEYSTORE}"; KS_PASS="${KS_PASS:?đặt KS_PASS}"
GRADLE="${GRADLE:-gradle}"
echo "sdk.dir=$SDK" > local.properties
"$GRADLE" -q --no-daemon assembleFamilyRelease assembleStoreRelease bundleStoreRelease
mkdir -p ../store
sign_apk() {  # $1 unsigned  $2 out
  "$BT/zipalign" -f -p 4 "$1" build/aligned.apk
  "$BT/apksigner" sign --ks "$KEYSTORE" --ks-pass "pass:$KS_PASS" --out "$2" build/aligned.apk
  rm -f "$2.idsig"
}
sign_apk build/outputs/apk/family/release/muse-family-release-unsigned.apk ../muse.apk
sign_apk build/outputs/apk/store/release/muse-store-release-unsigned.apk ../store/homemind-family.apk
cp build/outputs/bundle/storeRelease/muse-store-release.aab ../store/homemind-family.aab
jarsigner -keystore "$KEYSTORE" -storepass "$KS_PASS" -sigalg SHA256withRSA -digestalg SHA-256 \
  ../store/homemind-family.aab muse >/dev/null
echo "OK -> muse/muse.apk, muse/store/homemind-family.{apk,aab}"
