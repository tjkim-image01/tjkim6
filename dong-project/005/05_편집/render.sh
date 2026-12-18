#!/bin/bash
set -euo pipefail
swiftc -O 05_편집/film.swift -o .work/film
input=(-nostdin -v error -y -f rawvideo -pix_fmt rgba -video_size 720x1280 -framerate 24 -i -)
.work/film --board | ffmpeg "${input[@]}" -vf "scale=208:370:flags=lanczos,tile=6x4:padding=3:margin=3" -frames:v 1 -q:v 2 06_검수/장면표.jpg
if [[ "${1:-}" != "--board" ]];then
.work/film | ffmpeg "${input[@]}" -i 04_사운드/믹스.wav -map 0:v -map 1:a -c:v libx264 -crf 16 -preset fast -pix_fmt yuv420p -c:a aac -b:a 256k -movflags +faststart -metadata:s:a:0 language=kor -metadata title="아시아나에게 | 김태진의 32년" 07_완성/아시아나에게.mp4
fi
