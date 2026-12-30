#!/usr/bin/env bash
# Makes the moving images the home page shows when Safari won't autoplay its
# clips (see app/components/HeroFilm.tsx). Run it from the repo root after
# changing a clip in public/video. Needs ffmpeg and img2webp (package "webp").
set -euo pipefail
for clip in wide:960 tall:540; do
  name=${clip%:*}
  frames=$(mktemp -d)
  ffmpeg -y -v error -i "public/video/$name.mp4" -vf "fps=12,scale=${clip#*:}:-2:flags=lanczos" "$frames/%04d.png"
  img2webp -loop 0 -kmin 1 -kmax 1 -lossy -q 42 -m 5 -d 83 "$frames"/*.png -o "public/video/$name-loop.webp"
  rm -r "$frames"
done
