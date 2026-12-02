#!/usr/bin/env bash
set -euo pipefail
source "$(dirname "$0")/env.sh"
if [[ $# -lt 2 ]]; then echo 'Usage: bash cloud/render.sh check|preview|motion|frames PROJECT [options]'; exit 2; fi
cmd="$1"; project="$(realpath "$2")"; shift 2
case "$cmd" in
 check) defaults=(--strict);;
 preview) defaults=(--scale .25 --frames);;
 motion) defaults=(--scale .25 --fps 15 --shot 1);;
 frames) defaults=(--strict --workers 1 --budget 180);;
 *) echo "Unsupported command: $cmd"; exit 2;;
esac
# Additional flags may set preview times, frame ranges or time budget, but not change backend.
for arg in "$@"; do if [[ "$arg" == --backend || "$arg" == --gpu ]]; then echo 'Cloud wrapper uses native EGL; use render.mjs directly only after revalidation.'; exit 2; fi; done
cd "$BS_SKILL"
exec node scripts/render.mjs "$cmd" "$project" "${defaults[@]}" --backend quality "$@"
