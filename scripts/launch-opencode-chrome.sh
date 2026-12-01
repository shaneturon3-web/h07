#!/usr/bin/env bash
set -euo pipefail

base_url="${H07_BASE_URL:-http://127.0.0.1:8765}"
chrome=""
for candidate in google-chrome google-chrome-stable chromium chromium-browser; do
  if command -v "$candidate" >/dev/null 2>&1; then chrome="$candidate"; break; fi
done
if [[ -n "${CHROME_BIN:-}" ]]; then chrome="$CHROME_BIN"; fi
if [[ -z "$chrome" ]]; then
  echo "Chrome/Chromium not found. Install it or set CHROME_BIN=/path/to/chrome." >&2
  exit 2
fi

health="$(curl -fsS --max-time 5 "$base_url/health")"
grep -q '"status":"ok"' <<<"$health" || { echo "h07 API is not healthy at $base_url" >&2; exit 3; }
theme="$(curl -fsS --max-time 5 -X POST "$base_url/themes/opencode-harness/select")"
grep -q '"id":"opencode-harness"' <<<"$theme" || { echo "OpenCode theme selection failed" >&2; exit 4; }

echo "Opening OpenCode h07 surface: $base_url/"
exec "$chrome" --new-window "$base_url/"
