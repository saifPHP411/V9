#!/usr/bin/env bash
# Run in Codex Cloud environment setup, where dependency downloads are permitted.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SKILL="$ROOT/.agents/skills/blocky-shorts"
node -e 'if(!require("node:module").registerHooks) throw Error("Select Node 22.15+ or 24 in the environment")'
if [[ "${1:-}" == --install ]]; then
  if ! command -v ffmpeg >/dev/null || ! command -v ffprobe >/dev/null || ! python3 -c 'import ctypes; ctypes.CDLL("libEGL.so.1"); ctypes.CDLL("libGL.so.1")' 2>/dev/null; then
    SUDO=(); if [[ $(id -u) != 0 ]]; then SUDO=(sudo -n); fi
    "${SUDO[@]}" apt-get update
    "${SUDO[@]}" apt-get install -y ffmpeg libegl1 libgl1 libegl-mesa0 libgl1-mesa-dri
  fi
  if ! python3 -c 'import numpy,PIL' 2>/dev/null; then
    python3 -m venv "$ROOT/.venv"
    "$ROOT/.venv/bin/python" -m pip install 'numpy>=1.26,<3' 'Pillow>=10,<13'
  fi
  if ! (cd "$SKILL" && node -e 'try{require("@napi-rs/canvas")}catch{require("skia-canvas")}'); then
    npm install --prefix "$ROOT" --no-save --package-lock=false @napi-rs/canvas@0.1.80
  fi
fi
source "$ROOT/cloud/env.sh"
for bin in ffmpeg ffprobe; do command -v "$bin"; done
(cd "$SKILL" && node -e 'try{require("@napi-rs/canvas")}catch{require("skia-canvas")}')
"$BS_PYTHON" -c 'import numpy,PIL,ctypes; ctypes.CDLL("libEGL.so.1"); ctypes.CDLL("libGL.so.1")'
# Actual graphics context, not just a shared-library probe.
PYTHONPATH="$SKILL/scripts" "$BS_PYTHON" -c 'import importlib.util; s=importlib.util.spec_from_file_location("egl",__import__("os").environ["BS_SKILL"]+"/scripts/quality-egl.py"); m=importlib.util.module_from_spec(s); s.loader.exec_module(m); m.setup_surface(64,64); print("EGL 4x MSAA context OK")'
(cd "$SKILL" && node --test tests/*.test.mjs)
