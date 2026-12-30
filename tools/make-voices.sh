#!/bin/bash
# lines.tsv から合成音声を作る。すでにあるファイルは上書きしない(家族の録音を守るため)。
cd "$(dirname "$0")/.." || exit 1
tmp=$(mktemp -d)
while IFS=$'\t' read -r id text; do
  [ -z "$id" ] && continue
  [ -e "audio/$id.m4a" ] && continue
  say -v Kyoko -r 150 -o "$tmp/$id.aiff" "$text" </dev/null &&
  afconvert -f m4af -d aac "$tmp/$id.aiff" "audio/$id.m4a" </dev/null || echo "失敗: $id"
done < tools/lines.tsv
rm -rf "$tmp"
