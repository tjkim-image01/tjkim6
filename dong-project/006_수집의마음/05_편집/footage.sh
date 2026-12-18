#!/bin/bash
# 006_수집의마음 · 아시아나(005) 방식 프레임 추출 스크립트
# 02_자료의 원본 인트로 · 기존 3D · 매장 실사 · 신규 Google Flow 3D 동영상을 720x1280 24fps 프레임으로 추출합니다.
set -eu

cd "$(dirname "$0")/.."

function extract_clip {
  local name="$1" src="$2" ss="$3" frames="$4" vf="$5"
  if [[ ! -s "$src" ]]; then
    echo "[SKIP] 아직 파일 없음: $src"
    return 0
  fi
  mkdir -p ".work/$name"
  ffmpeg -v error -y -ss "$ss" -i "$src" -an -vf "fps=24,$vf" -frames:v "$frames" -q:v 2 -start_number 0 ".work/$name/%03d.jpg"
  echo "[OK] .work/$name ($frames frames)"
}

# 1. 원본 인트로 (002에서 인트로만 분리)
extract_clip intro_common 02_자료/03_인트로/02_원본인트로_무엇을수집하시나요_9x16.mp4 0 91 'scale=720:1280'
extract_clip intro_ep01   02_자료/03_인트로/03_원본인트로_EP01도입_9x16.mp4 0 132 'scale=720:1280'

# 2. 기존 005 아시아나 3D + 021 매장 실사 (아시아나 암버 색보정 적용)
extract_clip s51_jet   02_자료/04_매장및기존3D/005_S51_여객기와_고지도3D.mp4 0 192 'scale=720:1280'
extract_clip s52_paris 02_자료/04_매장및기존3D/005_S52_고서점_역광3D.mp4 0 143 'scale=720:1280'
extract_clip mapbook   02_자료/04_매장및기존3D/005_mapbook_책펼침.mp4 0 95 'crop=404:720:428:0,scale=720:1280'
extract_clip store_books 02_자료/04_매장및기존3D/021_매장실사_고서책장.mp4 0.5 140 'crop=404:720:438:0,scale=720:1280,eq=saturation=0.78:brightness=-0.05,colorbalance=rs=0.06:bs=-0.09'
extract_clip store_maps  02_자료/04_매장및기존3D/021_매장실사_고지도코너.mp4 1.25 120 'crop=404:720:345:0,scale=720:1280,eq=saturation=0.78:brightness=-0.05,colorbalance=rs=0.06:bs=-0.09'

# 3. 신규 Google Flow 3D 동영상 (생성 후 02_자료/06_3D동영상/ 에 저장되면 자동 추출)
extract_clip ep01_shop    02_자료/06_3D동영상/EP01_S1_유럽고서점.mp4 0 192 'scale=720:1280'
extract_clip ep07_mapfly  02_자료/06_3D동영상/EP07_S1_한국해3D비행.mp4 0 192 'scale=720:1280'
extract_clip ep04_harvard 02_자료/06_3D동영상/EP04_S1_하버드도서관3D.mp4 0 192 'scale=720:1280'
