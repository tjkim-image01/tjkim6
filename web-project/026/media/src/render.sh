set -e
cd /private/tmp/claude-501/s/917496019028/scratchpad/026
FF=/opt/homebrew/bin/ffmpeg
OUT=/Users/jatu/app/tjkim6/web-project/026/media
mkdir -p $OUT
rm -rf frames-h frames-v
node render.js 1920 1080 frames-h
$FF -nostdin -loglevel error -y -framerate 30 -i frames-h/%05d.jpg -vf "scale=in_range=full:out_range=tv,format=yuv420p" -c:v libx264 -preset slow -crf 24 -tune animation -profile:v high -movflags +faststart -an $OUT/.promo-new.mp4
$FF -nostdin -loglevel error -y -i frames-h/00234.jpg -q:v 3 $OUT/promo-poster.jpg
node render.js 1080 1920 frames-v
$FF -nostdin -loglevel error -y -framerate 30 -i frames-v/%05d.jpg -vf "scale=in_range=full:out_range=tv,format=yuv420p" -c:v libx264 -preset slow -crf 25 -tune animation -profile:v high -movflags +faststart -an $OUT/.promo-vertical-new.mp4
echo ALLDONE
mv $OUT/.promo-new.mp4 $OUT/promo.mp4; mv $OUT/.promo-vertical-new.mp4 $OUT/promo-vertical.mp4; echo SWAPPED
