#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"
source cloud/env.sh
export PATH="$HOME/.opencode/bin:$HOME/.local/bin:$PATH"
command -v opencode >/dev/null || { echo 'Run bash codespaces/setup.sh first.' >&2; exit 1; }
umask 077
STATE="${XDG_STATE_HOME:-$HOME/.local/state}/streamchaos-opencode"
mkdir -p "$STATE"
chmod 700 "$STATE"
exec 9>"$STATE/start.lock"
flock 9
port_open() {
  python3 -c 'import socket; s=socket.socket(); s.settimeout(0.5); exit(s.connect_ex(("127.0.0.1",4096)) != 0)'
}
show_url() {
  echo 'Keep forwarded port 4096 Private.'
  if [[ -n "${CODESPACE_NAME:-}" && -n "${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN:-}" ]]; then
    printf 'Open: https://%s-4096.%s\n' "$CODESPACE_NAME" "$GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN"
  fi
}
if port_open; then
  if [[ ! -s "$STATE/pid" || ! -s "$STATE/password" ]] || ! kill -0 "$(cat "$STATE/pid")" 2>/dev/null; then
    echo 'Port 4096 is occupied by an existing process. Stop the old foreground OpenCode (Ctrl+C in its terminal), then run this script again.' >&2
    exit 1
  fi
  echo 'OpenCode is already running.'
  show_url
  exit 0
fi
if [[ ! -s "$STATE/password" ]]; then
  python3 -c 'import secrets; print(secrets.token_urlsafe(32))' >"$STATE/password"
fi
chmod 600 "$STATE/password"
export OPENCODE_PASSWORD="$(cat "$STATE/password")"
export OPENCODE_SERVER_PASSWORD="$OPENCODE_PASSWORD"
# The detached server outlives the terminal, but not a stopped Codespace.
nohup opencode serve --hostname 0.0.0.0 --port 4096 </dev/null >"$STATE/server.log" 2>&1 9>&- &
pid=$!
printf '%s\n' "$pid" >"$STATE/pid"
for ((i=0;i<30;i++)); do
  if ! kill -0 "$pid" 2>/dev/null; then
    echo "OpenCode failed to start. Inspect $STATE/server.log privately." >&2
    exit 1
  fi
  if port_open; then
    echo 'OpenCode started in the background.'
    show_url
    echo 'Username: opencode. To view your password privately:'
    echo 'cat "${XDG_STATE_HOME:-$HOME/.local/state}/streamchaos-opencode/password"'
    exit 0
  fi
  sleep 1
done
echo "OpenCode startup not confirmed; inspect $STATE/server.log privately." >&2
exit 1
