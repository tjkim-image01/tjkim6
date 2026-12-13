#!/bin/zsh
set -eu
cd "$(dirname "$0")/source"
if [[ ! -d node_modules/yaml ]]; then
  npm ci --no-audit --no-fund
fi
exec node tools/editor.mjs
