#!/usr/bin/env bash
# Build HomeMind:
#   muse/muse.apk               bản của Robert (cz.robert.muse, cài đè v1–v5, giữ đăng nhập)
#   muse/ban/HomeMind.apk       bản bán cho khách (app.homemind.family, danh sách trống)
# Cần: ANDROID_SDK (platforms;android-34, build-tools;35.0.0), Gradle 8.9+, JDK 17+, KEYSTORE + KS_PASS (KHÔNG để trong repo)
set -euo pipefail
cd "$(dirname "$0")"
SDK="${ANDROID_SDK:?đặt ANDROID_SDK}"; BT="$SDK/build-tools/35.0.0"
KEYSTORE="${KEYSTORE:?đặt KEYSTORE}"; KS_PASS="${KS_PASS:?đặt KS_PASS}"
GRADLE="${GRADLE:-gradle}"
echo "sdk.dir=$SDK" > local.properties
"$GRADLE" -q --no-daemon assembleFamilyRelease assembleBanRelease
mkdir -p ../ban
sign_apk() {  # $1 unsigned  $2 out
  "$BT/zipalign" -f -p 4 "$1" build/aligned.apk
  "$BT/apksigner" sign --ks "$KEYSTORE" --ks-pass "pass:$KS_PASS" --out "$2" build/aligned.apk
  rm -f "$2.idsig"
}
sign_apk build/outputs/apk/family/release/muse-family-release-unsigned.apk ../muse.apk
sign_apk build/outputs/apk/ban/release/muse-ban-release-unsigned.apk ../ban/HomeMind.apk
echo "OK -> muse/muse.apk, muse/ban/HomeMind.apk"
