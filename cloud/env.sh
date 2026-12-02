# Source in each new shell. No GPU assumption; let Mesa select its available driver.
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
export BS_SKILL="$ROOT/.agents/skills/blocky-shorts"
if [[ -x "$ROOT/.venv/bin/python" ]]; then export BS_PYTHON="$ROOT/.venv/bin/python"; else export BS_PYTHON="${BS_PYTHON:-python3}"; fi
export NODE_PATH="$ROOT/node_modules${NODE_PATH:+:$NODE_PATH}"
export EGL_PLATFORM=surfaceless
export LP_NUM_THREADS="${LP_NUM_THREADS:-2}"
export OMP_NUM_THREADS="${OMP_NUM_THREADS:-2}"
