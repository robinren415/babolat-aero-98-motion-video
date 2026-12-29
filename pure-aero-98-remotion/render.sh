#!/bin/bash
# Renders the film with Remotion in resumable chunks (one browser per process), then encodes. Usage: ./render.sh [workdir]
# Set CHROME to a chrome-headless-shell binary to skip Remotion's own browser download.
cd "$(dirname "$0")"; W=${1:-out/work}; mkdir -p "$W/f" out; N=2040; C=85; export W C CHROME COMP
[ -d "$W/bundle" ] || npx remotion bundle src/index.tsx --out-dir="$W/bundle" >/dev/null
chunk(){ a=$1; b=$((a+C-1)); [ $b -gt 2039 ] && b=2039; [ -f "$W/$a.ok" ] && return; for try in 1 2 3; do rm -rf "$W/c$a"; timeout 900 npx remotion render "$W/bundle" ${COMP:-PureAero98} "$W/c$a" --sequence --image-format=jpeg --jpeg-quality=97 --frames=$a-$b ${CHROME:+--browser-executable=$CHROME} --gl=swangle --concurrency=1 >"$W/$a.log" 2>&1; [ "$(ls "$W/c$a" 2>/dev/null | grep -c jpeg)" = $((b-a+1)) ] && { i=$a; for f in $(ls "$W/c$a"/*.jpeg | sort -V); do mv "$f" "$W/f/$(printf %05d $i).jpg"; i=$((i+1)); done; touch "$W/$a.ok"; return; }; done; echo "chunk $a failed"; }; export -f chunk
seq 0 $C $((N-1)) | xargs -P ${JOBS:-4} -I{} bash -c 'chunk {}'
[ "$(ls "$W/f" | wc -l)" = $N ] || { echo "missing frames: $(ls "$W/f" | wc -l)/$N"; exit 1; }
ffmpeg -v error -y -framerate 60 -i "$W/f/%05d.jpg" -i public/${AUDIO:-audio.wav} -vf "scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p" -c:v libx264 -preset medium -crf 17 -profile:v high -color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 192k -movflags +faststart out/${OUT:-pure-aero-98-v4.mp4} && ls -la out/*.mp4
