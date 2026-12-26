#!/bin/bash
# Studio (fa/, non toccato) + riprese (fs/) + audio originale -> Sile-nuovo.mp4
cd /home/claude/intro; rm -rf tutti; mkdir tutti
for i in $(seq 0 104); do n=$(printf %03d $i); ln -s ../fa/$n.jpg tutti/$n.jpg; done
for i in $(seq 105 575); do n=$(printf %03d $i); ln -s ../fs/$n.jpg tutti/$n.jpg; done
[ $(ls -L tutti | wc -l) = 576 ] || { echo "mancano fotogrammi"; exit 1; }
ffmpeg -v error -y -framerate 24 -i tutti/%03d.jpg -i /home/claude/hyperplus/Resources/nfc/demo/Sile.mp4 -map 0:v -map 1:a -vf "scale=1280:720:flags=lanczos:in_range=full:out_range=tv,format=yuv420p,setsar=1" -c:v libx264 -preset slow -crf ${CRF:-28} -x264-params "zones=0,104,b=1.45" -maxrate 9M -bufsize 9M -profile:v high -level 3.1 -pix_fmt yuv420p -r 24 -c:a copy -movflags +faststart -map_metadata -1 Sile-nuovo.mp4
ls -l Sile-nuovo.mp4
ffmpeg -v error -y -i Sile-nuovo.mp4 -vf "select='not(mod(n,12))',scale=480:-1,tile=6x8" -vsync 0 -frames:v 1 -q:v 3 sigla-foglio.jpg
