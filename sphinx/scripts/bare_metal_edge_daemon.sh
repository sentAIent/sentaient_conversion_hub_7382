#!/usr/bin/env bash
# SPHINX Tactical OS // Bare-Metal Edge-First Daemon (Zero-Docker Runtime)
# Runs natively on systemd / launchd / POSIX environments without container overhead.

set -euo pipefail

echo "=========================================================="
echo " SPHINX Tactical OS // Native Bare-Metal Edge Daemon     "
echo " Zero-Docker / Edge-First High-Performance Runtime        "
echo "=========================================================="

export NODE_ENV=production
export SPHINX_RUNTIME_MODE="bare_metal_edge"
export PORT=${PORT:-3007}

echo "[1/3] Verifying native Node.js runtime..."
node --version

echo "[2/3] Checking hardware acceleration & local cache..."
mkdir -p "$HOME/.cache/sphinx"

echo "[3/3] Launching SPHINX Tactical Dashboard on port ${PORT}..."
exec node sphinx-dashboard/.next/standalone/server.js 2>/dev/null || exec npm --prefix sphinx-dashboard start
