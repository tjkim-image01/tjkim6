#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p .build
swiftc -O film.swift -o .build/film
input=(-hide_banner -loglevel error -y -f rawvideo -pix_fmt rgba -s 720x1280 -r 24 -i -)
.build/film --board | ffmpeg "${input[@]}" -vf 'scale=324:576:flags=lanczos,tile=4x2:padding=6:margin=6:color=0xffffff' -frames:v 1 -q:v 2 005-board.jpg
if [[ "${1:-}" != "--board" ]]; then
.build/film | ffmpeg "${input[@]}" -c:v libx264 -pix_fmt yuv420p -crf 16 -preset fast -movflags +faststart 005-preview.mp4
fi
