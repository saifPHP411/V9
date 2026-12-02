#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"
SUDO=(); if [[ $(id -u) != 0 ]]; then SUDO=(sudo -n); fi
"${SUDO[@]}" apt-get update
"${SUDO[@]}" apt-get install -y ca-certificates curl unzip ffmpeg python3 python3-venv libegl1 libgl1 libegl-mesa0 libgl1-mesa-dri
bash cloud/setup.sh --install
export PATH="$HOME/.opencode/bin:$HOME/.local/bin:$PATH"
if ! command -v opencode >/dev/null; then
  installer="$(mktemp)"
  trap 'rm -f "$installer"' EXIT
  curl --fail --silent --show-error --location https://opencode.ai/v2/install -o "$installer"
  bash "$installer"
fi
export PATH="$HOME/.opencode/bin:$HOME/.local/bin:$PATH"
command -v opencode >/dev/null || { echo 'OpenCode not on PATH; reopen terminal or inspect installer output.' >&2; exit 1; }
opencode --version
test -f .agents/skills/blocky-shorts/SKILL.md
echo 'Setup verified. Run: bash codespaces/start.sh'
