#!/usr/bin/env bash
set -Eeuo pipefail

ROOT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

usage() {
  echo "Usage: bash scripts/termux.sh {setup|start}" >&2
}

check_node_version() {
  if ! node -e 'const [major, minor] = process.versions.node.split(".").map(Number); process.exit(major > 22 || (major === 22 && minor >= 12) ? 0 : 1)'; then
    echo "Node.js 22.12 or newer is required. Update Termux packages with: pkg upgrade" >&2
    exit 1
  fi
}

setup() {
  if ! command -v pkg >/dev/null 2>&1; then
    echo "This setup command requires Termux (pkg was not found)." >&2
    exit 1
  fi

  local packages=()
  if ! command -v node >/dev/null 2>&1 || ! command -v npm >/dev/null 2>&1; then
    packages+=(nodejs-lts)
  fi
  if ! command -v python3 >/dev/null 2>&1; then
    packages+=(python)
  fi
  if ((${#packages[@]})); then
    pkg install -y "${packages[@]}"
  fi

  check_node_version
  if ! python3 -c 'import sys; sys.exit(0 if sys.version_info >= (3, 10) else 1)'; then
    echo "Python 3.10 or newer is required." >&2
    exit 1
  fi

  npm install --no-package-lock
  if [[ ! -x "$ROOT_DIR/.venv/bin/python" ]]; then
    python3 -m venv .venv
  fi
  .venv/bin/python -m pip install -r local_knowledge/requirements.txt
  echo "Setup complete. Start the app with: bash scripts/termux.sh start"
}

start() {
  check_node_version
  if [[ ! -x "$ROOT_DIR/.venv/bin/python" ]] || \
    ! .venv/bin/python -c 'import fastapi, httpx, uvicorn' >/dev/null 2>&1 || \
    [[ ! -d "$ROOT_DIR/node_modules" ]]; then
    echo "Dependencies are missing. Run: bash scripts/termux.sh setup" >&2
    exit 1
  fi

  export HOST="${HOST:-127.0.0.1}"
  export LOCAL_HOST="${LOCAL_HOST:-127.0.0.1}"
  exec bash scripts/dev-local.sh
}

case "${1:-}" in
  setup)
    setup
    ;;
  start)
    start
    ;;
  *)
    usage
    exit 2
    ;;
esac
