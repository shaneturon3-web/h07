#!/usr/bin/env bash
set -euo pipefail
root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
base_url="${H07_BASE_URL:-http://127.0.0.1:18765}"
if ! curl -fsS --max-time 2 "$base_url/health" >/dev/null 2>&1; then
  H07_API_PORT=18765 nohup node "$root/web/h07-api.mjs" >"${TMPDIR:-/tmp}/h07-opencode.log" 2>&1 &
  for _ in $(seq 1 20); do
    curl -fsS --max-time 1 "$base_url/health" >/dev/null 2>&1 && break
    sleep .2
  done
fi
cd "$root"
H07_BASE_URL="$base_url" exec "$root/scripts/launch-opencode-chrome.sh"
