#!/usr/bin/env bash
# Đóng gói muse/index.html thành muse/muse.apk
# Cần: ANDROID_SDK (build-tools;35.0.0, platforms;android-34), JDK 17+, KEYSTORE + KS_PASS (không để trong repo)
set -euo pipefail
cd "$(dirname "$0")"
SDK="${ANDROID_SDK:?đặt ANDROID_SDK}"; BT="$SDK/build-tools/35.0.0"; JAR="$SDK/platforms/android-34/android.jar"
KEYSTORE="${KEYSTORE:?đặt KEYSTORE}"; KS_PASS="${KS_PASS:?đặt KS_PASS}"
OUT=$(mktemp -d); trap 'rm -rf "$OUT"' EXIT
mkdir -p "$OUT/assets" "$OUT/gen" "$OUT/cls"
cp ../index.html "$OUT/assets/index.html"
"$BT/aapt2" compile --dir res -o "$OUT/res.zip"
"$BT/aapt2" link -o "$OUT/base.apk" -I "$JAR" --manifest AndroidManifest.xml -A "$OUT/assets" --java "$OUT/gen" "$OUT/res.zip"
javac -source 8 -target 8 -encoding UTF-8 -nowarn -classpath "$JAR" -d "$OUT/cls" $(find src "$OUT/gen" -name '*.java') 2>&1 | grep -v '^Picked up' || true
(cd "$OUT/cls" && jar cf ../app.jar .)
"$BT/d8" --release --min-api 24 --lib "$JAR" --output "$OUT" "$OUT/app.jar"
(cd "$OUT" && zip -qj base.apk classes.dex)
"$BT/zipalign" -f -p 4 "$OUT/base.apk" "$OUT/aligned.apk"
"$BT/apksigner" sign --ks "$KEYSTORE" --ks-pass "pass:$KS_PASS" --out ../muse.apk "$OUT/aligned.apk"
rm -f ../muse.apk.idsig
echo "OK -> muse/muse.apk"
