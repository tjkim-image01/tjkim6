set -eu
ffmpeg -loglevel error -y -i 04_사운드/낭독.wav -i 04_사운드/귀국길.wav -i 04_사운드/기류.wav -filter_complex '[0:a]highpass=f=78,equalizer=f=1800:t=q:w=1.1:g=1.0,acompressor=threshold=0.19:ratio=1.55:attack=15:release=190:makeup=1.18,pan=stereo|c0=c0|c1=c0[v];[1:a]volume=0.83[m];[v][m][2:a]amix=inputs=3:normalize=0,alimiter=limit=0.855:level=false:latency=1,afade=t=out:st=59:d=1' -ar 48000 -c:a pcm_s24le 04_사운드/믹스.wav
ffmpeg -v error -y -i 04_사운드/믹스.wav -b:a 224k 07_완성/아시아나에게.mp3
