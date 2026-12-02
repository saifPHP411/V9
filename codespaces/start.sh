#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"
source cloud/env.sh
export PATH="$HOME/.opencode/bin:$HOME/.local/bin:$PATH"
command -v opencode >/dev/null || { echo 'Run bash codespaces/setup.sh first.' >&2; exit 1; }
# Never commit the password. It is generated separately for each launch.
if [[ -z "${OPENCODE_PASSWORD:-}" ]]; then
  export OPENCODE_PASSWORD="$(python3 -c 'import secrets; print(secrets.token_urlsafe(24))')"
fi
export OPENCODE_SERVER_PASSWORD="$OPENCODE_PASSWORD"
echo 'Keep forwarded port 4096 Private in GitHub Codespaces.'
echo 'OpenCode username: opencode'
printf 'OpenCode password (keep private): %s\n' "$OPENCODE_PASSWORD"
if [[ -n "${CODESPACE_NAME:-}" && -n "${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN:-}" ]]; then
  printf 'Open in your signed-in browser: https://%s-4096.%s\n' "$CODESPACE_NAME" "$GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN"
fi
exec opencode serve --hostname 0.0.0.0 --port 4096
