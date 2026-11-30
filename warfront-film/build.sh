#!/bin/sh
# One-command rebuild: voices → speech check → events → mix → subtitles → picture → master.
set -e
LIB=/c/Users/Ganesh/lemo-opuscar
HERE=$(cd "$(dirname "$0")" && pwd)
export LIB
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the library folder"; exit 1; }
sh "$HERE/tools/fonts.sh"
cd "$LIB"
PY="$LIB/.venv/bin/python"
"$PY" core/audio/sampler.py --need "$HERE/mix.py"
"$PY" core/tts/tts.py "$HERE/voices/tts_lines.json" "$HERE/voices"
"$PY" core/tts/asr_check.py "$HERE/voices/tts_lines.json" "$HERE/voices" --lang en
node core/render/events.mjs "$HERE"
"$PY" "$HERE/mix.py"
node "$HERE/tools/cues.mjs" "$HERE" > "$HERE/out/cues.json"
"$PY" core/render/srt.py "$HERE/out/cues.json" "$HERE/subtitles_en.srt"
node core/render/video.mjs "$HERE" --fps 24 --workers 4 --out "$HERE/out/video.mp4"
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/warfront-film.mp4" 24 0
ffmpeg -y -loglevel error -ss 46.5 -i "$HERE/warfront-film.mp4" -frames:v 1 -q:v 2 "$HERE/poster.jpg"
echo "done: $HERE/warfront-film.mp4"
