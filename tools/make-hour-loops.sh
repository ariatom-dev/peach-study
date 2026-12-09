#!/bin/bash
n=$1
d=$(ffprobe -v error -show_entries format=duration -of csv=p=0 /tmp/audio_orig/$n.mp3)
N=$(python3 -c "import math;print(math.ceil(3600/$d))")
ffmpeg -v error -y -stream_loop $N -i /tmp/audio_orig/$n.mp3 -t 3600 -c:a libmp3lame -b:a 48k -compression_level 9 -ac 2 /tmp/hr/$n.mp3
