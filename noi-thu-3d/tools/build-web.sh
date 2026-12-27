#!/usr/bin/env bash
# Đóng gói bản web cài được (iPhone / Android / máy tính) vào dist-web/ để đưa lên GitHub Pages.
set -euo pipefail
cd "$(dirname "$0")/.."
OUT=dist-web; rm -rf "$OUT"; mkdir -p "$OUT/js" "$OUT/assets/fonts" "$OUT/assets/ui" "$OUT/assets/icons"
cp index.html manifest.webmanifest "$OUT/"
cp js/*.js js/THREE-LICENSE.txt "$OUT/js/"
cp assets/animals.webp "$OUT/assets/"
cp assets/fonts/* "$OUT/assets/fonts/"
cp assets/ui/*.webp "$OUT/assets/ui/"
cp assets/icons/*.png "$OUT/assets/icons/"
touch "$OUT/.nojekyll"
VER=$(cd "$OUT" && find . -type f ! -name sw.js -print0 | sort -z | xargs -0 sha256sum | sha256sum | cut -c1-10)
FILES=$(cd "$OUT" && { echo './'; find . -type f ! -name '.nojekyll' | sed 's#^\./##' | sort; } | python3 -c 'import sys,json;print(json.dumps([l.strip() if l.strip()=="./" else "./"+l.strip() for l in sys.stdin if l.strip()]))')
python3 - "$VER" "$FILES" <<'PY'
import sys
v,f=sys.argv[1],sys.argv[2]
s=open('sw.template.js').read().replace('__VERSION__',v).replace('__FILES__',f)
open('dist-web/sw.js','w').write(s)
PY
echo "Xong: $OUT ($(du -sh $OUT | cut -f1), phiên bản $VER)"
