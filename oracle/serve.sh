#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"
source cloud/env.sh
export PATH="$HOME/.local/streamchaos-node/bin:$HOME/.local/bin:$HOME/.opencode/bin:$PATH"
STATE="${XDG_STATE_HOME:-$HOME/.local/state}/streamchaos-oracle"
umask 077
mkdir -p "$STATE"
if [[ ! -s "$STATE/password" ]]; then
  python3 -c 'import secrets; print(secrets.token_urlsafe(32))' >"$STATE/password"
fi
chmod 600 "$STATE/password"
export OPENCODE_PASSWORD="$(cat "$STATE/password")"
export OPENCODE_SERVER_PASSWORD="$OPENCODE_PASSWORD"
exec opencode serve --hostname 127.0.0.1 --port 4096
