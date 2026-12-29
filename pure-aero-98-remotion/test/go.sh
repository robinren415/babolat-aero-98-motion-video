#!/bin/bash
# racket turntable stills. Usage: test/go.sh outDir [views]
cd "$(dirname "$0")/.."; S=${1:-out/turntable}; mkdir -p "$S"; NODE_PATH=$(npm root -g) node test/run.mjs "$S" $2 && cd "$S" && n=$(ls ?.png|wc -l) && ffmpeg -v error -y -pattern_type glob -i '?.png' -vf "tile=$(( n>3?3:n ))x$(( (n+2)/3 )),scale=2100:-1" -frames:v 1 s.jpg
