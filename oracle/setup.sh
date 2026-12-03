#!/usr/bin/env bash
# Ubuntu ARM64/x64, run as the normal SSH user, not root.
set -euo pipefail
[[ "$(id -u)" != 0 ]] || { echo 'Run as your normal SSH user, not root.' >&2; exit 1; }
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"
[[ "$ROOT" != *[[:space:]%]* && "$HOME" != *[[:space:]%]* ]] || { echo 'Use a path without spaces or percent signs.' >&2; exit 1; }
sudo apt-get update
sudo apt-get install -y ca-certificates curl git xz-utils ffmpeg python3 python3-venv libegl1 libgl1 libegl-mesa0 libgl1-mesa-dri util-linux dbus-user-session
export PATH="$HOME/.local/streamchaos-node/bin:$HOME/.local/bin:$HOME/.opencode/bin:/usr/local/bin:/usr/bin:/bin"
if ! node -e 'if(!require("node:module").registerHooks) process.exit(1)' 2>/dev/null; then
  case "$(uname -m)" in aarch64|arm64) ARCH=arm64;; x86_64) ARCH=x64;; *) echo 'Unsupported architecture'; exit 1;; esac
  TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT
  BASE=https://nodejs.org/dist/latest-v24.x
  curl -fSL --retry 3 "$BASE/SHASUMS256.txt" -o "$TMP/SHASUMS256.txt"
  awk -v a="$ARCH" '$2 ~ ("^node-v24[.][0-9]+[.][0-9]+-linux-" a "[.]tar[.]xz$") {print; exit}' "$TMP/SHASUMS256.txt" >"$TMP/checksum"
  FILE="$(awk '{print $2}' "$TMP/checksum")"
  [[ -n "$FILE" ]] || { echo 'Node archive not found'; exit 1; }
  curl -fSL --retry 3 "$BASE/$FILE" -o "$TMP/$FILE"
  (cd "$TMP" && sha256sum -c checksum)
  mkdir -p "$HOME/.local/streamchaos-node"
  tar -xJf "$TMP/$FILE" --strip-components=1 -C "$HOME/.local/streamchaos-node"
fi
node -v
# Keep Python and canvas dependencies inside the V9 workspace.
if [[ ! -x "$ROOT/.venv/bin/python" ]]; then python3 -m venv "$ROOT/.venv"; fi
"$ROOT/.venv/bin/python" -m pip install 'numpy>=1.26,<3' 'Pillow>=10,<13'
npm install --prefix "$ROOT" --no-save --package-lock=false @napi-rs/canvas@0.1.80
bash cloud/setup.sh
if ! command -v opencode >/dev/null; then
  npm install --prefix "$HOME/.local" -g @opencode/cli
fi
opencode --version
mkdir -p "$HOME/.config/systemd/user"
# Use only user-owned services, not the existing PeakCut service.
cat >"$HOME/.config/systemd/user/streamchaos-opencode.service" <<EOF
[Unit]
Description=Stream Chaos private OpenCode
[Service]
Type=simple
WorkingDirectory=$ROOT
Environment=PATH=$HOME/.local/streamchaos-node/bin:$HOME/.local/bin:$HOME/.opencode/bin:/usr/local/bin:/usr/bin:/bin
ExecStart=/bin/bash $ROOT/oracle/serve.sh
Restart=on-failure
RestartSec=5
[Install]
WantedBy=default.target
EOF
cat >"$HOME/.config/systemd/user/streamchaos-render.service" <<EOF
[Unit]
Description=Stream Chaos resumable render
ConditionPathExists=$ROOT/projects/.render-queue/enabled
[Service]
Type=simple
WorkingDirectory=$ROOT
Environment=PATH=$HOME/.local/streamchaos-node/bin:$HOME/.local/bin:$HOME/.opencode/bin:/usr/local/bin:/usr/bin:/bin
Environment=LP_NUM_THREADS=2
Environment=OMP_NUM_THREADS=2
ExecStart=/bin/bash $ROOT/codespaces/render-job.sh worker
Nice=10
KillMode=control-group
TimeoutStopSec=30
[Install]
WantedBy=default.target
EOF
sudo loginctl enable-linger "$(id -un)"
systemctl --user daemon-reload
systemctl --user enable --now streamchaos-opencode.service
systemctl --user enable --now streamchaos-render.service
# Check actual HTTP listener, not merely systemd process status.
for i in $(seq 1 30); do
  if systemctl --user is-active --quiet streamchaos-opencode.service && curl -s --max-time 2 -o /dev/null http://127.0.0.1:4096/; then
    echo 'OpenCode is listening privately on 127.0.0.1:4096.'
    echo 'From the phone use an SSH tunnel; do not open this port publicly.'
    echo 'Check render queue: bash oracle/render.sh status'
    exit 0
  fi
  sleep 1
done
echo 'OpenCode listener not verified. Check: journalctl --user -u streamchaos-opencode -n 40 --no-pager' >&2
exit 1
