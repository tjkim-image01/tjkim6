#!/bin/bash
# 044 · 이야기 글을 말투 검사(tools/talk-check)에 넣는다.   tools/check-story.sh items/07-xxx.md [...]
cd "$(dirname "$0")/.."
for f in "$@"; do
  text=$(awk '/^## /{on=($0 ~ /^## 이야기/)} on && !/^## /{print}' "$f")
  echo "== $f  ($(printf '%s' "$text" | tr -d '\n' | wc -m | tr -d ' ')자)"
  node ../../tools/talk-check/check.mjs --text "$text" | tail -n +1
done
