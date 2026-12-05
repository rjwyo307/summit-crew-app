#!/bin/sh
# Stamp a new build id into public/index.html and public/version.txt (open phones reload to the new version).
set -e
cd "$(dirname "$0")/../public"
B=$(date -u +%Y%m%d%H%M%S)
sed -i "s/const BUILD='[^']*'/const BUILD='$B'/" index.html
printf '%s\n' "$B" > version.txt
echo "build $B"
