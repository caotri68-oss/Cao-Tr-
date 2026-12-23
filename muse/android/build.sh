#!/usr/bin/env bash
# Build muse/muse.apk từ muse/index.html + vỏ Android (Gradle).
# Cần: ANDROID_SDK (platforms;android-34, build-tools;35.0.0), Gradle 8.9+, JDK 17+, KEYSTORE + KS_PASS (KHÔNG để trong repo)
set -euo pipefail
cd "$(dirname "$0")"
SDK="${ANDROID_SDK:?đặt ANDROID_SDK}"; BT="$SDK/build-tools/35.0.0"
KEYSTORE="${KEYSTORE:?đặt KEYSTORE}"; KS_PASS="${KS_PASS:?đặt KS_PASS}"
GRADLE="${GRADLE:-gradle}"
echo "sdk.dir=$SDK" > local.properties
"$GRADLE" -q --no-daemon assembleRelease
UNSIGNED=build/outputs/apk/release/muse-release-unsigned.apk
"$BT/zipalign" -f -p 4 "$UNSIGNED" build/aligned.apk
"$BT/apksigner" sign --ks "$KEYSTORE" --ks-pass "pass:$KS_PASS" --out ../muse.apk build/aligned.apk
rm -f ../muse.apk.idsig
echo "OK -> muse/muse.apk"
