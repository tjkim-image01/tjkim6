#!/bin/bash
# 이 Mac에서만 쓸 수 있는 1분짜리 일회용 로그인
set -eu
cd "$(dirname "$0")/../.."
export PATH="$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
if ! curl -fsS http://127.0.0.1:5600/__shop/me >/dev/null 2>&1; then
  if lsof -iTCP:5600 -sTCP:LISTEN >/dev/null 2>&1; then
    echo '5600에서 기존 서버를 종료한 다음 다시 열어 주세요.'
    exit 1
  fi
  nohup node tools/feedback/server.mjs > /dev/null 2>&1 </dev/null &
  sleep 1
  curl -fsS http://127.0.0.1:5600/__shop/me >/dev/null
fi
umask 077
dir="$HOME/.local/share/tjkim6/shop-032"
ticket=$(openssl rand -hex 32)
printf '%s\n' "$ticket" > "$dir/admin-ticket"
open "http://localhost:5600/web-project/032/admin.html#entry=$ticket"
