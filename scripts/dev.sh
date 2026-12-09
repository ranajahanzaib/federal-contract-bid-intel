#!/bin/sh
set -eu

api_port=${API_PORT:-8080}
api_addr=${API_ADDR:-:$api_port}
(cd apps/api && API_ADDR="$api_addr" GOCACHE="${GOCACHE:-/tmp/capturelens-go-cache}" go run ./cmd/api) &
api_pid=$!
cleanup() {
  kill "$api_pid" 2>/dev/null || true
}
trap cleanup EXIT INT TERM

attempt=0
while ! curl --silent --fail "http://127.0.0.1:$api_port/healthz" >/dev/null; do
  attempt=$((attempt + 1))
  if [ "$attempt" -ge 30 ]; then
    echo "Scoring API did not become healthy; the web app will start, but assessments may fail." >&2
    break
  fi
  sleep 1
done

pnpm --dir apps/web build
web_port=${PORT:-3000}
while nc -z 127.0.0.1 "$web_port" 2>/dev/null; do
  web_port=$((web_port + 1))
done
echo "Serving CaptureLens on http://localhost:$web_port"
API_URL="${API_URL:-http://127.0.0.1:$api_port}" PORT="$web_port" pnpm --dir apps/web start
