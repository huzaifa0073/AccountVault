#!/usr/bin/env sh
# Local full-stack: Wrangler Pages Functions (API + D1) + Vite (UI with /api proxy).
set -eu

ROOT="$(CDPATH= cd -- "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

export CLOUDFLARE_ACCOUNT_ID="${CLOUDFLARE_ACCOUNT_ID:-6ad108657877669406a41cc47fe2b254}"

sh scripts/stop-dev.sh
npm run db:local

npx wrangler pages dev public \
  --ip 127.0.0.1 \
  --port 8788 &
WRANGLER_PID=$!

cleanup() {
  kill "$WRANGLER_PID" 2>/dev/null || true
  sh scripts/stop-dev.sh >/dev/null 2>&1 || true
}
trap cleanup INT TERM EXIT

i=0
while ! lsof -nP -iTCP:8788 -sTCP:LISTEN >/dev/null 2>&1; do
  i=$((i + 1))
  if [ "$i" -gt 80 ]; then
    echo "API server did not start on 127.0.0.1:8788" >&2
    exit 1
  fi
  sleep 0.1
done

echo "API ready (proxied through Vite at /api)"
exec npm run dev:vite
