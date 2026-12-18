#!/usr/bin/env bash
# Run only on a reviewed, already edited public clip (entry, rooms, no secrets).
set -euo pipefail
cd "$(dirname "$0")/.."
if [[ $# != 1 ]]; then echo "Usage: scripts/tour.sh /path/to/edited-video.mp4"; exit 1; fi
ffmpeg -hide_banner -nostdin -n -i "$1" -map 0:v:0 -an -sn -dn -map_metadata -1 -map_chapters -1 \
 -vf "fps=25,scale='min(1920,iw)':-2:force_divisible_by=2,format=yuv420p" \
 -c:v libx264 -movflags +faststart -g 6 -keyint_min 6 -sc_threshold 0 -crf 20 -preset medium frontend/public/tour.mp4
