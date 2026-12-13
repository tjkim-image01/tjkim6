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
cd .. && exec python3 -m http.server $PORT --bind 127.0.0.1
