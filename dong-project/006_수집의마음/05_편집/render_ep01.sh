#!/bin/bash
set -euo pipefail
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
cd "$(dirname "$0")/.."

mkdir -p .work 06_검수 07_완성
swiftc -O 05_편집/ep01_film.swift -o .work/ep01_film

input=(-nostdin -v error -y -f rawvideo -pix_fmt rgba -video_size 720x1280 -framerate 24 -i -)

# 1. Storyboard contact sheet (24 key timestamps, 6x4)
.work/ep01_film --board | ffmpeg "${input[@]}" \
  -vf "scale=208:370:flags=lanczos,tile=6x4:padding=3:margin=3" \
  -frames:v 1 -q:v 2 06_검수/EP01_장면표.jpg

# 2. Prestige 9:16 Thumbnail
.work/ep01_film --cover | ffmpeg "${input[@]}" \
  -frames:v 1 -q:v 2 07_완성/EP01_썸네일.jpg

# 3. Full 54s 9:16 MP4 render
if [[ "${1:-}" != "--board" ]]; then
  .work/ep01_film | ffmpeg "${input[@]}" \
    -i 04_사운드/EP01_mix.wav \
    -map 0:v -map 1:a \
    -c:v libx264 -crf 16 -preset fast -pix_fmt yuv420p \
    -c:a aac -b:a 256k -movflags +faststart \
    -metadata:s:a:0 language=kor \
    -metadata title="수집의 마음 EP.01 | 눈앞의 우리 책을 몰라본 날" \
    07_완성/EP01_눈앞의우리책을몰라본날.mp4
fi
