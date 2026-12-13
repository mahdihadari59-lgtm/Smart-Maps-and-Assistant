#!/usr/bin/env bash
set -Eeuo pipefail

ROOT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

PORT="${PORT:-3000}"
HOST="${HOST:-0.0.0.0}"
LOCAL_HOST="${LOCAL_HOST:-$HOST}"

if [[ -x "$ROOT_DIR/.venv/bin/python" ]]; then
  PYTHON="$ROOT_DIR/.venv/bin/python"
else
  PYTHON="${PYTHON:-python3}"
fi

if ! "$PYTHON" -c 'import sys; sys.exit(0 if sys.version_info >= (3, 10) else 1)'; then
  echo "Python 3.10 or newer is required for the local knowledge services." >&2
  exit 1
fi

if ! "$PYTHON" -c 'import fastapi, httpx, uvicorn' >/dev/null 2>&1; then
  echo "Python dependencies missing. Install with: $PYTHON -m pip install -r local_knowledge/requirements.txt" >&2
  exit 1
fi

export PYTHONPATH="$ROOT_DIR${PYTHONPATH:+:$PYTHONPATH}"
export PORT HOST LOCAL_HOST

node --import tsx server.ts &
frontend_pid=$!
"$PYTHON" -m uvicorn local_knowledge.api:app --host "$LOCAL_HOST" --port 8000 &
api_pid=$!
"$PYTHON" -m uvicorn local_knowledge.graph_api:app --host "$LOCAL_HOST" --port 8001 &
graph_pid=$!

cleanup() {
  trap - EXIT INT TERM
  for process_id in "$frontend_pid" "$api_pid" "$graph_pid"; do
    if kill -0 "$process_id" 2>/dev/null; then
      kill "$process_id" 2>/dev/null || true
    fi
  done
  wait "$frontend_pid" "$api_pid" "$graph_pid" 2>/dev/null || true
}
trap cleanup EXIT INT TERM

echo "HDP local stack: UI/API http://127.0.0.1:$PORT, offline API :8000, graph :8001"
wait -n "$frontend_pid" "$api_pid" "$graph_pid"
