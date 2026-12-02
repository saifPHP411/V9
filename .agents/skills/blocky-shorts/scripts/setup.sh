#!/usr/bin/env bash
# Check local requirements. --install allows downloading a missing Python or browser dependency.
set -u
skill_scripts="$(cd "$(dirname "$0")" && pwd)"
failed=0
install=false
if [ "${1:-}" = "--install" ]; then install=true; fi
for binary in node ffmpeg ffprobe python3; do
  if command -v "$binary" >/dev/null; then
    printf 'OK  %s\n' "$binary"
  else
    printf 'Missing %s\n' "$binary"
    failed=1
  fi
done
if command -v python3 >/dev/null; then
  if "$install" && ! python3 -c 'import numpy' 2>/dev/null; then
    python3 -m pip install numpy || true
  fi
  if "$install" && ! python3 -c 'from PIL import Image' 2>/dev/null; then python3 -m pip install Pillow || true; fi
  if ! python3 -c 'from PIL import Image' 2>/dev/null; then printf 'Missing Pillow (native lens processing). Install with python3 -m pip install Pillow.\n'; failed=1; fi
  if python3 -c 'import numpy' 2>/dev/null; then
    printf 'OK  Python numpy\n'
  else
    printf 'Missing Python numpy. Install with python3 -m pip install numpy.\n'
    failed=1
  fi
fi
if command -v node >/dev/null; then
  if ! (cd "$skill_scripts" && node -e 'globalThis.WebSocket || require("ws")') 2>/dev/null; then
    printf 'Rendering requires Node.js 22+ or the ws package in scripts/.\n'
    failed=1
  fi
  chrome_path="$(node "$skill_scripts/render.mjs" browser)" || true
  egl_ready=false
  if node -e 'if (!require("node:module").registerHooks) process.exit(1); try {require("@napi-rs/canvas")} catch {try {require("skia-canvas")} catch {require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES+"/@napi-rs/canvas")}}' 2>/dev/null &&
     python3 -c 'import ctypes; ctypes.CDLL("libEGL.so.1"); ctypes.CDLL("libGL.so.1")' 2>/dev/null; then
    egl_ready=true
  fi
  if [ -z "$chrome_path" ] && ! "$egl_ready" && "$install"; then
    if command -v npx >/dev/null; then
      npx --yes @puppeteer/browsers install chrome-headless-shell@stable --path "${HOME}/.cache/puppeteer" || true
      chrome_path="$(node "$skill_scripts/render.mjs" browser)" || true
    fi
    if [ -z "$chrome_path" ] && command -v python3 >/dev/null; then
      if python3 -c 'import playwright' 2>/dev/null || python3 -m pip install playwright; then
        python3 -m playwright install chromium || true
      fi
      chrome_path="$(node "$skill_scripts/render.mjs" browser)" || true
    fi
  fi
  if [ -n "$chrome_path" ]; then
    printf 'OK  browser %s\n' "$chrome_path"
  elif "$egl_ready"; then
    printf 'OK  native quality renderer dependencies (EGL, OpenGL, Node canvas)\n'
  else
    printf 'No working Chrome/Chromium binary. Install one or set CHROME_PATH to its executable.\n'
    failed=1
  fi
fi
if [ ! -d "$skill_scripts/../assets/sfx" ]; then
  printf 'Bundled sound effects missing. Re-extract the skill ZIP.\n'
  failed=1
fi
exit "$failed"
