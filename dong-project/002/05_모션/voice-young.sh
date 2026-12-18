#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
work="$(mktemp -d)"
trap 'rm -f "$work/base.wav" "$work/shift.wav"; rmdir "$work"' EXIT
ffmpeg -v error -i ../001/voice/scene-01.wav -af 'volume=-6dB' -c:a pcm_f32le "$work/base.wav"
rubberband -q -3 -f 1.095 "$work/base.wav" "$work/shift.wav"
ffmpeg -y -v error -i "$work/shift.wav" -af 'highpass=f=74,equalizer=f=2300:t=q:w=0.85:g=1.0,volume=5dB,alimiter=limit=0.838:attack=5:release=65:level=false:latency=true,apad' -t 60 -ar 48000 -c:a pcm_s24le 02_음성/TJ-Kim-40대-음성시안.wav
