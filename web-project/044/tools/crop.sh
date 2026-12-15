#!/bin/bash
# 044 · 매장 영상에서 물건만 잘라 사진으로 만든다.
#   tools/crop.sh <key> <초> <x> <y> <w> <h> [파일이름=shot.jpg]
# 좌표는 2560×1440 장면 기준 (원본 3840×2160 의 2/3). 긴 변이 1600px 을 넘으면 줄인다.
# 사람 얼굴이 들어가지 않게 잡는다.
set -e
cd "$(dirname "$0")/.."
key=$1; t=$2; x=$3; y=$4; w=$5; h=$6; name=${7:-shot.jpg}
[ -z "$h" ] && { echo "쓰는 법: tools/crop.sh <key> <초> <x> <y> <w> <h> [파일이름]"; exit 1; }
src=../../src/DJI_20261211162707_0447_D.MP4
mkdir -p "media/items/$key"
X=$((x*3/2)); Y=$((y*3/2)); W=$((w*3/2)); H=$((h*3/2))
ffmpeg -v error -y -hwaccel videotoolbox -ss "$t" -i "$src" -frames:v 1 \
  -vf "crop=$W:$H:$X:$Y,scale='if(gt(iw,ih),min(1600,iw),-2)':'if(gt(iw,ih),-2,min(1600,ih))'" -q:v 3 "media/items/$key/$name"
echo "media/items/$key/$name  $(sips -g pixelWidth -g pixelHeight "media/items/$key/$name" 2>/dev/null | awk '/pixel/{printf "%s ", $2}')"
