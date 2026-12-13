#!/bin/bash
# tjkim6 런처 켜기. Finder 에서 더블클릭하면 된다. 끄기: 이 터미널 창에서 Ctrl+C
cd "$(dirname "$0")" || exit 1
PORT=5600
python3 build.py || exit 1
URL="http://127.0.0.1:$PORT/luncher/"
if lsof -iTCP:$PORT -sTCP:LISTEN >/dev/null 2>&1; then
  echo "이미 켜져 있어요 → $URL"
  open "$URL"
  exit 0
fi
echo "런처: $URL   (끄기: Ctrl+C)"
( sleep 1; open "$URL" ) &
cd ..
# 모든 화면 왼쪽 아래에 "고칠 것 적기" 대화창을 붙이는 서버 (tools/feedback). node 가 없으면 예전 방식으로 연다 (대화창 없음)
if command -v node >/dev/null 2>&1; then
  PORT=$PORT exec node tools/feedback/server.mjs
fi
exec python3 -m http.server $PORT --bind 127.0.0.1
