#!/bin/bash
set -eu
function extract_clip {
  mkdir -p ".work/$1"
  ffmpeg -v error -y -ss "$3" -i "$2" -an -vf "fps=24,$5" -frames:v "$4" -q:v 2 -start_number 0 ".work/$1/%03d.jpg"
}
case "${1:-}" in
paris) extract_clip paris 02_자료/연출/S52.mp4 0 143 'scale=720:1280' ;;
*)
extract_clip jet 02_자료/연출/S51.mp4 0 192 'scale=720:1280'
extract_clip mapbook 02_자료/연출/mapbook.mp4 0 95 'crop=404:720:428:0,scale=720:1280'
extract_clip store ../../web-project/021/media/clips/maps.mp4 1.25 98 'crop=404:720:345:0,scale=720:1280,eq=saturation=0.78:brightness=-0.05,colorbalance=rs=0.06:bs=-0.09'
if [[ ! -s .work/sky.mp4 ]]; then
  curl -fsSL 'https://www.pexels.com/download/video/10612387/' -o .work/sky.mp4
fi
extract_clip wing .work/sky.mp4 1 131 'crop=1214:2160:828:0,scale=720:1280,eq=saturation=1.25'
extract_clip late .work/sky.mp4 30 135 'crop=1214:2160:1050:0,scale=720:1280,eq=saturation=1.26'
extract_clip book ../../web-project/042/resources/hero.mp4 1 104 'scale=-2:1280,crop=720:1280:790:0'
esac
