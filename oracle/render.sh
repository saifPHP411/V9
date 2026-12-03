#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"
export PATH="$HOME/.local/streamchaos-node/bin:$HOME/.local/bin:$HOME/.opencode/bin:$PATH"
export STREAMCHAOS_RENDER_SYSTEMD=1
exec bash codespaces/render-job.sh "$@"
