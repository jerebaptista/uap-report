#!/usr/bin/env bash
# Idempotent Cloud Agent install: project deps first, then best-effort CodeGraph.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

CODEGRAPH_VERSION="1.6.7"
# Pin the installer to the v1.6.7 release commit, not a moving branch.
INSTALL_URL="https://raw.githubusercontent.com/colbymchenry/codegraph/1dd70eb2f9987e2110f8962557f467f6107a94ae/install.sh"
LOCAL_BIN="${HOME}/.local/bin"
CODEGRAPH_BIN="${LOCAL_BIN}/codegraph"

warn() {
  echo "Warning: $*" >&2
}

ensure_line() {
  local file="$1"
  local line="$2"
  touch "$file"
  if ! grep -Fqx "$line" "$file"; then
    printf '\n%s\n' "$line" >> "$file"
  fi
}

persist_shell_env() {
  local path_line='export PATH="$HOME/.local/bin:$PATH"'
  local telemetry_line='export CODEGRAPH_TELEMETRY=0'
  local rc

  for rc in "${HOME}/.profile" "${HOME}/.bashrc"; do
    ensure_line "$rc" "$path_line"
    ensure_line "$rc" "$telemetry_line"
  done

  if [ -d /etc/profile.d ]; then
    local profile_d="/etc/profile.d/codegraph.sh"
    local content
    content="$(printf '%s\n%s\n' "$path_line" "$telemetry_line")"
    if [ -w /etc/profile.d ]; then
      printf '%s\n' "$content" > "$profile_d" || true
    elif command -v sudo >/dev/null 2>&1 && sudo -n true 2>/dev/null; then
      printf '%s\n' "$content" | sudo tee "$profile_d" >/dev/null || true
    fi
  fi
}

link_system_bin() {
  if [ -x "$CODEGRAPH_BIN" ] && [ -w /usr/local/bin ]; then
    ln -sf "$CODEGRAPH_BIN" /usr/local/bin/codegraph || true
  fi
}

codegraph_ready() {
  command -v codegraph >/dev/null 2>&1 || [ -x "$CODEGRAPH_BIN" ]
}

install_project_deps() {
  if [ -f package-lock.json ]; then
    npm ci
  elif [ -f package.json ]; then
    npm install
  fi
}

setup_codegraph() {
  persist_shell_env
  export PATH="${LOCAL_BIN}:${PATH}"
  export CODEGRAPH_TELEMETRY=0

  if ! codegraph_ready; then
    echo "Installing CodeGraph ${CODEGRAPH_VERSION}..."
    # CODEGRAPH_VERSION must be set on `sh`, not on `curl`.
    curl -fsSL "${INSTALL_URL}" | CODEGRAPH_VERSION="${CODEGRAPH_VERSION}" sh
  fi

  export PATH="${LOCAL_BIN}:${PATH}"
  link_system_bin

  if ! codegraph_ready; then
    warn "codegraph is not available after install (expected ${CODEGRAPH_BIN})"
    return 1
  fi

  echo "Using $(command -v codegraph || echo "$CODEGRAPH_BIN") ($(codegraph --version 2>/dev/null || "$CODEGRAPH_BIN" --version))"

  if [ -d .codegraph ]; then
    codegraph sync || codegraph init --local-only
  else
    codegraph init --local-only || codegraph sync
  fi
}

install_project_deps

if ! setup_codegraph; then
  warn "CodeGraph setup failed; continuing without the local index."
fi

exit 0
