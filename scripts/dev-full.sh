#!/usr/bin/env sh
# Reliable local full-stack: Vite (UI) + Wrangler Pages Functions (API + D1).
# Ignores stray CLI args (e.g. `npm run dev:full l`).
set -eu

ROOT="$(CDPATH= cd -- "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

export CLOUDFLARE_ACCOUNT_ID="${CLOUDFLARE_ACCOUNT_ID:-6ad108657877669406a41cc47fe2b254}"

sh scripts/stop-dev.sh
npm run db:local

# Start Vite first so Wrangler has a live proxy target.
npm run dev -- --host 127.0.0.1 --port 5173 --strictPort &
VITE_PID=$!

cleanup() {
  kill "$VITE_PID" 2>/dev/null || true
  sh scripts/stop-dev.sh >/dev/null 2>&1 || true
}
trap cleanup INT TERM EXIT

i=0
while ! lsof -nP -iTCP:5173 -sTCP:LISTEN >/dev/null 2>&1; do
  i=$((i + 1))
  if [ "$i" -gt 80 ]; then
    echo "Vite did not start on 127.0.0.1:5173" >&2
    exit 1
  fi
  sleep 0.1
done

echo "Vite ready on http://127.0.0.1:5173"
echo "Opening full stack on http://127.0.0.1:8788"

# Proxy-only mode (no command / no dist dir) avoids Wrangler arg conflicts.
# Force IPv4 so the proxy matches Vite's bind address.
npx wrangler pages dev \
  --ip 127.0.0.1 \
  --port 8788 \
  --proxy 5173
