#!/usr/bin/env bash
# NodePanel — mulai panel hosting Node.js di mesin ini.
set -euo pipefail

cd "$(dirname "$0")"

BLUE='\033[0;34m'; GREEN='\033[0;32m'; YELLOW='\033[0;33m'; RED='\033[0;31m'; NC='\033[0m'
say() { printf "${BLUE}➜${NC} %s\n" "$*"; }
ok()  { printf "${GREEN}✓${NC} %s\n" "$*"; }
warn(){ printf "${YELLOW}!${NC} %s\n" "$*"; }
die() { printf "${RED}✗${NC} %s\n" "$*" >&2; exit 1; }

# --- Prasyarat: Node.js >= 20 ---
if ! command -v node >/dev/null 2>&1; then
  die "Node.js tidak ditemukan. Pasang Node.js 20+ lalu jalankan ulang."
fi
NODE_MAJOR="$(node -p 'process.versions.node.split(".")[0]')"
if [ "$NODE_MAJOR" -lt 20 ]; then
  die "NodePanel butuh Node.js 20 atau lebih baru (terdeteksi $(node -v))."
fi
ok "Node.js $(node -v)"

# --- Arsitektur host (unduhan runtime Node.js & cloudflared) ---
HOST_ARCH="$(uname -m)"
case "$HOST_ARCH" in
  x86_64|amd64) ok "Arsitektur: Linux x64" ;;
  aarch64|arm64) ok "Arsitektur: Linux ARM64" ;;
  armv7l|armv6l|arm) warn "ARM 32-bit tidak didukung untuk unduhan runtime. Gunakan OS 64-bit (ARM64)." ;;
  *) warn "Arsitektur $HOST_ARCH belum didukung untuk unduhan runtime (butuh x64/ARM64 64-bit)." ;;
esac

# --- Variabel lingkungan (bisa ditimpa dari shell) ---
export PANEL_PORT="${PANEL_PORT:-7000}"
export DATA_DIR="${DATA_DIR:-$PWD/data}"
mkdir -p "$DATA_DIR"

# --- Dependency ---
if [ ! -d node_modules ] || [ ! -f node_modules/express/package.json ]; then
  say "Memasang dependency (npm install)…"
  npm install --no-audit --no-fund
fi
ok "Dependency siap"

# --- Engine terminal PTY (opsional) ---
if node -e "require('node-pty')" >/dev/null 2>&1; then
  ok "Terminal PTY: node-pty"
elif command -v python3 >/dev/null 2>&1; then
  warn "node-pty tidak tersedia; Terminal memakai fallback python3 pty."
else
  warn "node-pty dan python3 tidak tersedia; halaman Terminal akan nonaktif."
fi

# --- Font mockup (opsional, hanya bila belum ada) ---
if [ ! -d public/fonts ] || [ -z "$(ls -A public/fonts 2>/dev/null || true)" ]; then
  if [ -f "NodePanel – Dashboard Hosting Node.js.html" ]; then
    say "Mengekstrak font dari mockup…"
    npm run fonts >/dev/null 2>&1 || warn "Ekstraksi font dilewati (memakai font sistem)."
  fi
fi

# --- Macro: jalankan panel ---
say "Menjalankan NodePanel di port ${PANEL_PORT}"
printf "  Data   : %s\n" "$DATA_DIR"
printf "  Login  : admin / admin  (ganti kata sandi setelah masuk)\n"
printf "  Buka   : http://localhost:%s\n\n" "$PANEL_PORT"

exec node server.js
