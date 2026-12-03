#!/usr/bin/env bash
# Persistent, single-job rendering queue. All state stays in the ignored workspace.
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"
STATE="$ROOT/projects/.render-queue"
umask 077
mkdir -p "$STATE"
count_frames() {
  if [[ -d "$1/build/frames" ]]; then
    find "$1/build/frames" -maxdepth 1 -type f -name '*.png' | wc -l
  else
    echo 0
  fi
}
read_project() {
  [[ -s "$STATE/project" ]] || return 1
  PROJECT="$(cat "$STATE/project")"
  [[ "$PROJECT" == "$ROOT/projects/"* && -f "$PROJECT/story.json" ]]
}
launch() {
  [[ -f "$STATE/enabled" ]] || { echo 'No pending render.'; return 0; }
  read_project || { echo 'Queued project is missing.' >&2; return 1; }
  if ! flock -n "$STATE/worker.lock" true; then
    echo 'Render worker already running.'
    return 0
  fi
  if [[ "${STREAMCHAOS_RENDER_SYSTEMD:-0}" == 1 ]]; then
    systemctl --user start streamchaos-render.service
    echo "Oracle render service requested. Check: bash oracle/render.sh status"
    return 0
  fi
  nohup bash "$ROOT/codespaces/render-job.sh" worker </dev/null >>"$STATE/worker.log" 2>&1 &
  echo "Render worker launched (PID $!). Check: bash codespaces/render-job.sh status"
}
case "${1:-status}" in
  start)
    [[ $# == 2 ]] || { echo 'Usage: bash codespaces/render-job.sh start projects/EPISODE'; exit 2; }
    PROJECT="$(realpath -e "$2")"
    [[ "$PROJECT" == "$ROOT/projects/"* && -f "$PROJECT/story.json" ]] || { echo 'Choose an existing episode under projects/.' >&2; exit 2; }
    exec 8>"$STATE/control.lock"; flock 8
    if [[ -f "$STATE/enabled" ]] || ! flock -n "$STATE/worker.lock" true; then
      if [[ "$(cat "$STATE/project" 2>/dev/null || true)" != "$PROJECT" ]]; then
        echo 'Another episode is queued. Pause it and wait for its current batch to finish first.' >&2; exit 1
      fi
    fi
    printf '%s\n' "$PROJECT" >"$STATE/project.tmp"
    mv "$STATE/project.tmp" "$STATE/project"
    touch "$STATE/enabled"
    echo queued >"$STATE/status"
    flock -u 8; exec 8>&-
    launch
    ;;
  resume)
    launch
    ;;
  pause)
    rm -f "$STATE/enabled"
    echo paused >"$STATE/status"
    echo 'Pause requested. The current render batch may finish first; completed frames are kept.'
    ;;
  status)
    if read_project; then
      printf 'Project: %s\nSaved PNG frames: %s\n' "$PROJECT" "$(count_frames "$PROJECT")"
      if [[ -f "$PROJECT/build/render.json" ]]; then
        python3 - "$PROJECT/build/render.json" <<'PY'
import json, sys
try:
    m=json.load(open(sys.argv[1]))
    print("Total frames:",m["frames"])
    print("Resolution:",m["width"],"x",m["height"])
except (OSError,ValueError,KeyError):
    print("Render metadata not ready.")
PY
      fi
    else
      echo 'No episode queued.'
    fi
    if [[ -f "$STATE/status" ]]; then printf 'Status: '; cat "$STATE/status"; fi
    if ! flock -n "$STATE/worker.lock" true; then echo 'Worker: running'; else echo 'Worker: stopped'; fi
    if [[ -f "$STATE/worker.log" ]]; then tail -n 12 "$STATE/worker.log"; fi
    ;;
  worker)
    exec 9>"$STATE/worker.lock"
    flock -n 9 || exit 0
    read_project || exit 1
    while [[ -f "$STATE/enabled" ]]; do
      echo rendering >"$STATE/status"
      before="$(count_frames "$PROJECT")"
      echo "[$(date -Is)] starting batch; $before frames saved"
      # The renderer atomically saves each PNG and checks source/setting signatures.
      # Never delete frames or bypass a signature mismatch.
      if bash cloud/render.sh frames "$PROJECT" 2>&1 | tee "$STATE/last-batch.log"; then
        if grep -q '^DONE: all ' "$STATE/last-batch.log"; then
          rm -f "$STATE/enabled"
          echo frames-complete >"$STATE/status"
          echo 'All frames complete. Use the normal visual review and final encode workflow.'
          exit 0
        fi
      else
        rm -f "$STATE/enabled"
        echo failed >"$STATE/status"
        echo 'Render failed; frames preserved. Inspect status and fix the cause before starting again.' >&2
        exit 1
      fi
      after="$(count_frames "$PROJECT")"
      if [[ "$after" -le "$before" ]]; then
        rm -f "$STATE/enabled"
        echo no-progress >"$STATE/status"
        echo 'No new frames in this batch. Stopped to avoid wasting compute.' >&2
        exit 1
      fi
    done
    echo paused >"$STATE/status"
    ;;
  *) echo 'Usage: bash codespaces/render-job.sh start PROJECT | resume | pause | status'; exit 2;;
esac
