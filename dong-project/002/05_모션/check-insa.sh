#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
v=07_완성/수집의-마음-002-인사동.mp4
ffprobe -v error -show_entries stream=codec_name,width,height,avg_frame_rate,nb_frames,duration,sample_rate,channels:format=size,duration -of json "$v" >06_검수/인사동-정보.json
cat 06_검수/인사동-정보.json
ffmpeg -xerror -v error -y -i "$v" -filter_complex "[0:v]split=2[story][face];[story]select='eq(n,42)+eq(n,234)+eq(n,366)+eq(n,492)+eq(n,573)+eq(n,717)+eq(n,852)+eq(n,1047)+eq(n,1251)+eq(n,1410)+eq(n,1524)+eq(n,1716)',scale=448:252,tile=3x4:padding=4:margin=4:color=0x102f34[s];[face]select='eq(n,42)+eq(n,94)+eq(n,101)+eq(n,880)+eq(n,892)+eq(n,900)',crop=348:348:1216:516,tile=3x2:padding=4:margin=4:color=0x102f34[f]" -map '[s]' -frames:v 1 -q:v 2 06_검수/인사동-장면표.jpg -map '[f]' -frames:v 1 -q:v 1 06_검수/인사동-얼굴.jpg -map 0:a -f null -
ffmpeg -v error -y -i "$v" -vn -c:a copy -t 16.95 06_검수/인사동-목소리.m4a
ffmpeg -xerror -v error -i "$v" -f null -
