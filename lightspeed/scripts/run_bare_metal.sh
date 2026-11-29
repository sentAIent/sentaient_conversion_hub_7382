#!/usr/bin/env bash
# ==============================================================================
# LightSpeed Sentinel — Bare-Metal Local Runner (Zero-Docker Required)
# Launches frontend, AI engine, and local telemetry daemons directly on host OS
# ==============================================================================
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"
cd "${PROJECT_ROOT}"

echo "=========================================================="
echo "⚡ LightSpeed Sentinel — Bare-Metal Standalone Runner"
echo "=========================================================="

# 1. Verify Prerequisites
echo "[1/4] Verifying System Prerequisites..."
if ! command -v node &> /dev/null; then
  echo "❌ Error: Node.js is required but not installed."
  exit 1
fi
echo "   Node Version: $(node -v)"

PYTHON_BIN="/usr/bin/python3"
if [ ! -x "${PYTHON_BIN}" ]; then
  PYTHON_BIN="$(command -v python3 || true)"
fi
echo "   Python Executable: ${PYTHON_BIN} ($(${PYTHON_BIN} --version 2>&1))"

# 2. Check Port Availability
echo "[2/4] Verifying Ports (Frontend: 5173, AI Engine: 8000)..."
check_port() {
  local port=$1
  if lsof -i :"${port}" -sTCP:LISTEN -t >/dev/null 2>&1 ; then
    echo "   ⚠️ Warning: Port ${port} is already in use."
  else
    echo "   ✅ Port ${port} is available."
  fi
}
check_port 5173
check_port 8000

# 3. Validate Zero-OpenAI Policy & Environment
echo "[3/4] Running Enterprise Self-Health Audit..."
node tests/enterprise_features.test.mjs

# 4. Launch Services
echo "[4/4] Starting LightSpeed Sentinel Bare-Metal Services..."
echo "   - Backend AI Engine daemon at ai_engine/ai_server.py"
echo "   - WebApp Frontend at http://localhost:5173/"
echo "=========================================================="
echo "Press CTRL+C to terminate all services."

cleanup() {
  echo ""
  echo "🛑 Shutting down bare-metal services..."
  if [ -n "${AI_PID:-}" ] && kill -0 "${AI_PID}" 2>/dev/null; then
    kill "${AI_PID}" 2>/dev/null || true
  fi
  exit 0
}
trap cleanup SIGINT SIGTERM EXIT

if [ -f "ai_engine/ai_server.py" ]; then
  "${PYTHON_BIN}" ai_engine/ai_server.py > /dev/null 2>&1 &
  AI_PID=$!
  echo "   🚀 AI Engine started (PID: ${AI_PID})"
fi

npm run dev
